
// ======================================
// FINTRACK LOGIN AND LOGOUT
// ======================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const errorMessage = document.getElementById("errorMessage");

        if (username === "admin" && password === "123456") {

            localStorage.setItem("fintrackUser", username);
            window.location.href = "dashboard.html";

        } else {

            errorMessage.classList.remove("d-none");

        }

    });

}

function logout() {
    localStorage.removeItem("fintrackUser");
    window.location.href = "index.html";
}


// ======================================
// TRANSACTION MANAGEMENT
// ======================================

let transactions = JSON.parse(localStorage.getItem("fintrackTransactions")) || [];

const transactionForm = document.getElementById("transactionForm");

function saveTransactions() {
    localStorage.setItem("fintrackTransactions", JSON.stringify(transactions));
}

function displayTransactions() {

    const table = document.getElementById("transactionTable");

    if (!table) return;

    const search = document.getElementById("searchInput").value.toLowerCase();
    const filter = document.getElementById("typeFilter").value;

    table.innerHTML = "";

    const filtered = transactions.filter(item => {

        const matchesSearch =
            item.description.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        const matchesType =
            filter === "all" || item.type === filter;

        return matchesSearch && matchesType;

    });

    document.getElementById("emptyMessage")
        .classList.toggle("d-none", filtered.length !== 0);

    filtered.forEach(item => {

        const row = document.createElement("tr");

        const amountClass = item.type === "income" ? "text-success" : "text-danger";

        const sign = item.type === "income" ? "+" : "-";

        row.innerHTML = `
            <td>${escapeHTML(item.description)}</td>
            <td>${escapeHTML(item.category)}</td>
            <td>${escapeHTML(item.date)}</td>
            <td>
                <span class="badge ${item.type === "income" ? "text-bg-success" : "text-bg-danger"}">
                    ${item.type}
                </span>
            </td>
            <td class="${amountClass} fw-bold">
                ${sign} RM ${Number(item.amount).toFixed(2)}
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1"
                    onclick="editTransaction('${item.id}')">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="btn btn-sm btn-outline-danger"
                    onclick="deleteTransaction('${item.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;

        table.appendChild(row);

    });

}

// Escape user-entered text before displaying it in HTML.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function prepareAdd() {

    if (!transactionForm) return;

    transactionForm.reset();

    document.getElementById("editId").value = "";

    document.getElementById("modalTitle").textContent = "Add Transaction";

}

function editTransaction(id) {

    const item = transactions.find(t => t.id === id);

    if (!item) return;

    document.getElementById("editId").value = item.id;
    document.getElementById("description").value = item.description;
    document.getElementById("category").value = item.category;
    document.getElementById("date").value = item.date;
    document.getElementById("type").value = item.type;
    document.getElementById("amount").value = item.amount;

    document.getElementById("modalTitle").textContent = "Edit Transaction";

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("transactionModal")
    ).show();

}

function deleteTransaction(id) {

    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    transactions = transactions.filter(item => item.id !== id);

    saveTransactions();
    displayTransactions();

}

if (transactionForm) {

    transactionForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const id = document.getElementById("editId").value;

        const item = {
            id: id || String(Date.now()),
            description: document.getElementById("description").value.trim(),
            category: document.getElementById("category").value,
            date: document.getElementById("date").value,
            type: document.getElementById("type").value,
            amount: Number(document.getElementById("amount").value)
        };

        if (!item.description || !item.date || !Number.isFinite(item.amount) || item.amount <= 0) {
            alert("Please enter valid transaction details.");
            return;
        }

        if (id) {

            transactions = transactions.map(t => t.id === id ? item : t);

        } else {

            transactions.push(item);

        }

        saveTransactions();
        displayTransactions();

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("transactionModal")
        ).hide();

        transactionForm.reset();

    });

}

// Search and filter
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");

if (searchInput) {
    searchInput.addEventListener("input", displayTransactions);
}

if (typeFilter) {
    typeFilter.addEventListener("change", displayTransactions);
}

function resetFilters() {

    if (!searchInput || !typeFilter) return;

    searchInput.value = "";
    typeFilter.value = "all";

    displayTransactions();

}

// Display records when transaction page opens
displayTransactions();

// ======================================
// FINTRACK BUDGET MANAGEMENT
// ======================================

let budgets = JSON.parse(localStorage.getItem("fintrackBudgets")) || [];

const budgetForm = document.getElementById("budgetForm");

function saveBudgets() {
    localStorage.setItem("fintrackBudgets", JSON.stringify(budgets));
}

// Calculate expenses for a category and month
function calculateCategorySpending(category, month) {

    const savedTransactions =
        JSON.parse(localStorage.getItem("fintrackTransactions")) || [];

    return savedTransactions
        .filter(item =>
            item.type === "expense" &&
            item.category === category &&
            item.date.startsWith(month)
        )
        .reduce((total, item) => total + Number(item.amount), 0);

}

// Display all budgets
function displayBudgets() {

    const table = document.getElementById("budgetTable");

    if (!table) return;

    table.innerHTML = "";

    let totalBudgetAmount = 0;
    let totalSpentAmount = 0;

    budgets.forEach(item => {

        const spent = calculateCategorySpending(
            item.category,
            item.month
        );

        const remaining = Number(item.limit) - spent;

        const percentage = item.limit > 0
            ? (spent / item.limit) * 100
            : 0;

        const progress = Math.min(percentage, 100);

        const progressColor =
            percentage >= 100 ? "bg-danger" :
            percentage >= 75 ? "bg-warning" :
            "bg-success";

        totalBudgetAmount += Number(item.limit);
        totalSpentAmount += spent;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td class="fw-semibold">${escapeHTML(item.category)}</td>

            <td>${escapeHTML(item.month)}</td>

            <td>RM ${Number(item.limit).toFixed(2)}</td>

            <td class="text-danger fw-semibold">
                RM ${spent.toFixed(2)}
            </td>

            <td style="min-width:150px">
                <div class="progress" style="height:10px">
                    <div class="progress-bar ${progressColor}"
                         style="width:${progress}%">
                    </div>
                </div>

                <small class="text-secondary">
                    ${percentage.toFixed(1)}% used
                </small>

                ${remaining < 0
                    ? `<small class="text-danger d-block">Over budget by RM ${Math.abs(remaining).toFixed(2)}</small>`
                    : ""}
            </td>

            <td>
                <button class="btn btn-sm btn-outline-primary me-1"
                    onclick="editBudget('${item.id}')">
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button class="btn btn-sm btn-outline-danger"
                    onclick="deleteBudget('${item.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;

        table.appendChild(row);

    });

    document.getElementById("totalBudget").textContent =
        "RM " + totalBudgetAmount.toFixed(2);

    document.getElementById("totalSpent").textContent =
        "RM " + totalSpentAmount.toFixed(2);

    document.getElementById("remainingBudget").textContent =
        "RM " + (totalBudgetAmount - totalSpentAmount).toFixed(2);

    document.getElementById("budgetEmptyMessage")
        .classList.toggle("d-none", budgets.length !== 0);

}

// Prepare new budget
function prepareBudgetAdd() {

    if (!budgetForm) return;

    budgetForm.reset();

    document.getElementById("budgetEditId").value = "";

    document.getElementById("budgetModalTitle").textContent = "Add Budget";

    document.getElementById("budgetMonth").value =
        new Date().toISOString().slice(0, 7);

}

// Edit budget
function editBudget(id) {

    const item = budgets.find(budget => budget.id === id);

    if (!item) return;

    document.getElementById("budgetEditId").value = item.id;
    document.getElementById("budgetCategory").value = item.category;
    document.getElementById("budgetMonth").value = item.month;
    document.getElementById("budgetLimit").value = item.limit;

    document.getElementById("budgetModalTitle").textContent = "Edit Budget";

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("budgetModal")
    ).show();

}

// Delete budget
function deleteBudget(id) {

    if (!confirm("Are you sure you want to delete this budget?")) {
        return;
    }

    budgets = budgets.filter(item => item.id !== id);

    saveBudgets();
    displayBudgets();

}

// Save new or edited budget
if (budgetForm) {

    budgetForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const id = document.getElementById("budgetEditId").value;

        const category = document.getElementById("budgetCategory").value;
        const month = document.getElementById("budgetMonth").value;
        const limit = Number(document.getElementById("budgetLimit").value);

        if (!category || !month || !Number.isFinite(limit) || limit <= 0) {
            alert("Please enter valid budget details.");
            return;
        }

        const duplicate = budgets.some(item =>
            item.category === category &&
            item.month === month &&
            item.id !== id
        );

        if (duplicate) {
            alert("A budget for this category and month already exists.");
            return;
        }

        const budget = {
            id: id || String(Date.now()),
            category: category,
            month: month,
            limit: limit
        };

        if (id) {

            budgets = budgets.map(item =>
                item.id === id ? budget : item
            );

        } else {

            budgets.push(budget);

        }

        saveBudgets();
        displayBudgets();

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("budgetModal")
        ).hide();

        budgetForm.reset();

    });

}

// Load budget records
displayBudgets();

// ======================================
// FINTRACK CATEGORY MANAGEMENT
// ======================================

let categories = JSON.parse(
    localStorage.getItem("fintrackCategories")
) || [
    { id: "cat1", name: "Salary", type: "income", icon: "fa-money-bill-wave" },
    { id: "cat2", name: "Food", type: "expense", icon: "fa-utensils" },
    { id: "cat3", name: "Transport", type: "expense", icon: "fa-car" },
    { id: "cat4", name: "Shopping", type: "expense", icon: "fa-bag-shopping" },
    { id: "cat5", name: "Bills", type: "expense", icon: "fa-file-invoice" },
    { id: "cat6", name: "Entertainment", type: "expense", icon: "fa-film" }
];

function saveCategories() {
    localStorage.setItem(
        "fintrackCategories",
        JSON.stringify(categories)
    );
}

function displayCategories() {

    const list = document.getElementById("categoryList");

    if (!list) return;

    const search = document.getElementById("categorySearch").value.toLowerCase();

    const filter = document.getElementById("categoryFilter").value;

    const filtered = categories.filter(item => {

        const matchesSearch = item.name.toLowerCase().includes(search);

        const matchesType = filter === "all" || item.type === filter;

        return matchesSearch && matchesType;

    });

    list.innerHTML = "";

    document.getElementById("totalCategories").textContent = categories.length;

    document.getElementById("incomeCategories").textContent =
        categories.filter(item => item.type === "income").length;

    document.getElementById("expenseCategories").textContent =
        categories.filter(item => item.type === "expense").length;

    filtered.forEach(item => {

        const isIncome = item.type === "income";

        const card = document.createElement("div");

        card.className = "col-md-6 col-xl-4";

        card.innerHTML = `
            <div class="card border-0 shadow-sm h-100 p-3">

                <div class="d-flex justify-content-between align-items-start">

                    <div class="d-flex align-items-center gap-3">

                        <div class="rounded-3 p-3 ${isIncome ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}">
                            <i class="fa-solid ${item.icon} fa-xl"></i>
                        </div>

                        <div>
                            <h6 class="fw-bold mb-1">${escapeHTML(item.name)}</h6>

                            <span class="badge ${isIncome ? 'bg-success' : 'bg-danger'}">
                                ${isIncome ? 'Income' : 'Expense'}
                            </span>
                        </div>

                    </div>

                </div>

                <div class="mt-4 pt-3 border-top">

                    <button class="btn btn-sm btn-outline-primary me-2"
                        onclick="editCategory('${item.id}')">

                        <i class="fa-solid fa-pen me-1"></i> Edit

                    </button>

                    <button class="btn btn-sm btn-outline-danger"
                        onclick="deleteCategory('${item.id}')">

                        <i class="fa-solid fa-trash me-1"></i> Delete

                    </button>

                </div>

            </div>
        `;

        list.appendChild(card);

    });

    document.getElementById("categoryEmptyMessage")
        .classList.toggle("d-none", filtered.length !== 0);

}

// Prepare new category
function prepareCategoryAdd() {

    document.getElementById("categoryForm").reset();

    document.getElementById("categoryEditId").value = "";

    document.getElementById("categoryModalTitle").textContent =
        "Add Category";

}

// Choose an icon for the category
function getCategoryIcon(name) {

    const icons = {
        salary: "fa-money-bill-wave",
        food: "fa-utensils",
        transport: "fa-car",
        shopping: "fa-bag-shopping",
        bills: "fa-file-invoice",
        entertainment: "fa-film",
        health: "fa-heart-pulse",
        education: "fa-graduation-cap",
        savings: "fa-piggy-bank"
    };

    return icons[name.toLowerCase()] || "fa-tags";

}

// Add or edit category
const categoryForm = document.getElementById("categoryForm");

if (categoryForm) {

    categoryForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const id = document.getElementById("categoryEditId").value;

        const name = document.getElementById("categoryName").value.trim();

        const type = document.getElementById("categoryType").value;

        if (!name || !type) {
            alert("Please complete all category details.");
            return;
        }

        const duplicate = categories.some(item =>
            item.name.toLowerCase() === name.toLowerCase() &&
            item.type === type &&
            item.id !== id
        );

        if (duplicate) {
            alert("This category already exists.");
            return;
        }

        const category = {
            id: id || "cat" + Date.now(),
            name: name,
            type: type,
            icon: getCategoryIcon(name)
        };

        if (id) {

            categories = categories.map(item =>
                item.id === id ? category : item
            );

        } else {

            categories.push(category);

        }

        saveCategories();

        displayCategories();

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("categoryModal")
        ).hide();

        categoryForm.reset();

    });

}

// Edit category
function editCategory(id) {

    const item = categories.find(category => category.id === id);

    if (!item) return;

    document.getElementById("categoryEditId").value = item.id;

    document.getElementById("categoryName").value = item.name;

    document.getElementById("categoryType").value = item.type;

    document.getElementById("categoryModalTitle").textContent =
        "Edit Category";

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("categoryModal")
    ).show();

}

// Delete category
function deleteCategory(id) {

    const item = categories.find(category => category.id === id);

    if (!item) return;

    if (!confirm("Delete category " + item.name + "?")) return;

    categories = categories.filter(category => category.id !== id);

    saveCategories();

    displayCategories();

}

// Search and filter
const categorySearch = document.getElementById("categorySearch");

const categoryFilter = document.getElementById("categoryFilter");

if (categorySearch) {
    categorySearch.addEventListener("input", displayCategories);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", displayCategories);
}

// Load categories
displayCategories();


// ======================================
// FINTRACK REPORTS & ANALYTICS
// ======================================

(function () {

    const monthInput = document.getElementById("reportMonth");

    // Only run this section on reports.html
    if (!monthInput) return;

    let monthlyChart = null;
    let expenseChart = null;

    const transactions = JSON.parse(
        localStorage.getItem("fintrackTransactions")
    ) || [];

    function formatRM(amount) {
        return "RM " + Number(amount).toLocaleString("en-MY", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function getMonthKey(date) {
        return String(date).slice(0, 7);
    }

    function getMonthLabel(monthKey) {
        const parts = monthKey.split("-");
        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            1
        );

        return date.toLocaleDateString("en-MY", {
            month: "short",
            year: "numeric"
        });
    }

    function getMonthlyTransactions(month) {
        return transactions.filter(item =>
            item.date && getMonthKey(item.date) === month
        );
    }

    function updateReports() {

        const selectedMonth = monthInput.value;

        const selectedTransactions =
            getMonthlyTransactions(selectedMonth);

        const income = selectedTransactions
            .filter(item => item.type === "income")
            .reduce((total, item) => total + Number(item.amount), 0);

        const expenses = selectedTransactions
            .filter(item => item.type === "expense")
            .reduce((total, item) => total + Number(item.amount), 0);

        const savings = income - expenses;

        const savingsPercentage = income > 0
            ? (savings / income) * 100
            : 0;

        // Update summary cards
        document.getElementById("reportIncome").textContent =
            formatRM(income);

        document.getElementById("reportExpenses").textContent =
            formatRM(expenses);

        document.getElementById("reportSavings").textContent =
            formatRM(savings);

        document.getElementById("summaryIncome").textContent =
            formatRM(income);

        document.getElementById("summaryExpenses").textContent =
            formatRM(expenses);

        document.getElementById("savingsRate").textContent =
            savingsPercentage.toFixed(1) + "%";

        // Financial insight
        const insight = document.getElementById("financialInsight");

        if (income === 0 && expenses === 0) {

            insight.className = "alert alert-info mb-0";
            insight.textContent =
                "No transactions recorded for this month.";

        } else if (savings < 0) {

            insight.className = "alert alert-danger mb-0";
            insight.textContent =
                "Your expenses are higher than your income. Review your spending.";

        } else {

            insight.className = "alert alert-success mb-0";
            insight.textContent =
                "Good work! You have " + formatRM(savings) +
                " remaining after expenses.";

        }

        updateMonthlyChart(selectedMonth);
        updateExpenseChart(selectedTransactions);

    }

    // Monthly income and expense comparison
    function updateMonthlyChart(selectedMonth) {

        const parts = selectedMonth.split("-");

        const year = Number(parts[0]);
        const month = Number(parts[1]);

        const labels = [];
        const incomeData = [];
        const expenseData = [];

        // Show selected month and previous five months
        for (let i = 5; i >= 0; i--) {

            const date = new Date(year, month - 1 - i, 1);

            const monthKey =
                date.getFullYear() + "-" +
                String(date.getMonth() + 1).padStart(2, "0");

            const monthTransactions =
                getMonthlyTransactions(monthKey);

            const income = monthTransactions
                .filter(item => item.type === "income")
                .reduce((total, item) => total + Number(item.amount), 0);

            const expenses = monthTransactions
                .filter(item => item.type === "expense")
                .reduce((total, item) => total + Number(item.amount), 0);

            labels.push(getMonthLabel(monthKey));
            incomeData.push(income);
            expenseData.push(expenses);

        }

        const ctx = document.getElementById("monthlyChart");

        if (monthlyChart) {
            monthlyChart.destroy();
        }

        monthlyChart = new Chart(ctx, {

            type: "bar",

            data: {
                labels: labels,

                datasets: [
                    {
                        label: "Income",
                        data: incomeData,
                        backgroundColor: "#16A34A",
                        borderRadius: 5
                    },
                    {
                        label: "Expenses",
                        data: expenseData,
                        backgroundColor: "#DC3545",
                        borderRadius: 5
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "top"
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value => "RM " + value
                        }
                    }
                }

            }

        });

    }

    // Expense breakdown by category
    function updateExpenseChart(selectedTransactions) {

        const categoryTotals = {};

        selectedTransactions
            .filter(item => item.type === "expense")
            .forEach(item => {

                const category = item.category || "Other";

                categoryTotals[category] =
                    (categoryTotals[category] || 0) +
                    Number(item.amount);

            });

        const labels = Object.keys(categoryTotals);
        const values = Object.values(categoryTotals);

        const ctx = document.getElementById("expenseChart");

        if (expenseChart) {
            expenseChart.destroy();
        }

        expenseChart = new Chart(ctx, {

            type: "doughnut",

            data: {

                labels: labels.length ? labels : ["No expenses"],

                datasets: [{
                    data: values.length ? values : [1],

                    backgroundColor: labels.length
                        ? [
                            "#2563EB",
                            "#16A34A",
                            "#F59E0B",
                            "#DC3545",
                            "#8B5CF6",
                            "#0891B2",
                            "#64748B"
                        ]
                        : ["#E5E7EB"],

                    borderWidth: 2,
                    borderColor: "#FFFFFF"
                }]

            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    },

                    tooltip: {
                        callbacks: {
                            label: function(context) {

                                if (!labels.length) {
                                    return "No expenses recorded";
                                }

                                return context.label + ": " +
                                    formatRM(context.raw);

                            }
                        }
                    }
                }

            }

        });

    }

    // Set default month to current month
    const now = new Date();

    monthInput.value =
        now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");

    // Refresh report when month changes
    monthInput.addEventListener("change", updateReports);

    // Initial report
    updateReports();

})();


// ======================================
// FINTRACK DASHBOARD
// ======================================

function displayDashboard() {

    const balanceElement = document.getElementById("totalBalance");
    const incomeElement = document.getElementById("totalIncome");
    const expenseElement = document.getElementById("totalExpenses");
    const recentTable = document.getElementById("dashboardRecentTransactions");

    // Only run on dashboard.html
    if (!balanceElement || !incomeElement || !expenseElement || !recentTable) {
        return;
    }

    // Get the latest saved transactions
    const savedTransactions = JSON.parse(
        localStorage.getItem("fintrackTransactions")
    ) || [];

    // Calculate income and expenses
    const totalIncome = savedTransactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const totalExpenses = savedTransactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    const totalBalance = totalIncome - totalExpenses;

    // Format currency
    function formatRM(amount) {
        return "RM " + amount.toLocaleString("en-MY", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    // Update summary cards
    balanceElement.textContent = formatRM(totalBalance);
    incomeElement.textContent = formatRM(totalIncome);
    expenseElement.textContent = formatRM(totalExpenses);

    // Sort transactions from newest to oldest
    const recentTransactions = [...savedTransactions]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    // Display recent transactions
    recentTable.innerHTML = "";

    const emptyMessage = document.getElementById("dashboardEmptyMessage");

    if (emptyMessage) {
        emptyMessage.classList.toggle(
            "d-none",
            recentTransactions.length > 0
        );
    }

    recentTransactions.forEach(item => {

        const sign = item.type === "income" ? "+" : "-";
        const amountClass = item.type === "income"
            ? "text-success"
            : "text-danger";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(item.description)}</td>
            <td>${escapeHTML(item.category)}</td>
            <td>${escapeHTML(item.date)}</td>
            <td class="${amountClass} fw-bold">
                ${sign} ${formatRM(Number(item.amount))}
            </td>
        `;

        recentTable.appendChild(row);
    });
}

// Load dashboard information
displayDashboard();
