class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentSort = 'date';
        this.editingTaskId = null;

        this.init();
    }

    init() {
        this.loadTheme();
        this.renderTasks();
        this.setupEventListeners();
        this.updateStats();
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);

        const themeBtn = document.getElementById('theme-btn');
        themeBtn.innerHTML =
            savedTheme === 'dark'
                ? '<i class="fas fa-sun"></i>'
                : '<i class="fas fa-moon"></i>';
    }

    setupEventListeners() {
        document.getElementById('add-task-btn')
            .addEventListener('click', () => this.addTask());

        document.getElementById('task-input')
            .addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addTask();
            });

        document.getElementById('theme-btn').addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);

            const themeBtn = document.getElementById('theme-btn');
            themeBtn.innerHTML =
                newTheme === 'dark'
                    ? '<i class="fas fa-sun"></i>'
                    : '<i class="fas fa-moon"></i>';
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn')
                    .forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        document.getElementById('sort-select')
            .addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.renderTasks();
            });

        document.getElementById('clear-completed')
            .addEventListener('click', () => this.clearCompleted());

        document.getElementById('export-csv')
            .addEventListener('click', () => this.exportToCSV());

        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('edit-modal').style.display = 'none';
            });
        });

        document.getElementById('save-edit')
            .addEventListener('click', () => this.saveEdit());

        document.getElementById('edit-modal')
            .addEventListener('click', (e) => {
                if (e.target.id === 'edit-modal') {
                    document.getElementById('edit-modal').style.display = 'none';
                }
            });
    }

    addTask() {
        const input = document.getElementById('task-input');
        const dateInput = document.getElementById('task-date');
        const prioritySelect = document.getElementById('task-priority');

        const text = input.value.trim();
        if (!text) {
            this.showNotification('Please enter a task!', 'warning');
            return;
        }

        const task = {
            id: Date.now(),
            text,
            completed: false,
            date: dateInput.value || new Date().toISOString().split('T')[0],
            priority: prioritySelect.value,
            createdAt: new Date().toISOString(),
            order: this.tasks.length
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();

        input.value = '';
        dateInput.value = '';
        prioritySelect.value = 'medium';

        this.showNotification('Task added successfully!', 'success');
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();

        this.showNotification('Task deleted!', 'danger');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        this.editingTaskId = id;
        document.getElementById('edit-task-text').value = task.text;
        document.getElementById('edit-task-date').value = task.date;
        document.getElementById('edit-task-priority').value = task.priority;
        document.getElementById('edit-modal').style.display = 'flex';
    }

    saveEdit() {
        if (!this.editingTaskId) return;

        const task = this.tasks.find(t => t.id === this.editingTaskId);
        if (!task) return;

        task.text = document.getElementById('edit-task-text').value.trim();
        task.date = document.getElementById('edit-task-date').value;
        task.priority = document.getElementById('edit-task-priority').value;

        this.saveTasks();
        this.renderTasks();
        this.updateStats();

        document.getElementById('edit-modal').style.display = 'none';
        this.editingTaskId = null;

        this.showNotification('Task updated!', 'success');
    }

    clearCompleted() {
        const completedCount = this.tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
            this.showNotification('No completed tasks to clear!', 'warning');
            return;
        }

        if (confirm(`Clear ${completedCount} completed task(s)?`)) {
            this.tasks = this.tasks.filter(task => !task.completed);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();

            this.showNotification('Completed tasks cleared!', 'success');
        }
    }

    filterTasks() {
        const today = new Date().toISOString().split('T')[0];

        switch (this.currentFilter) {
            case 'pending':
                return this.tasks.filter(t => !t.completed);
            case 'completed':
                return this.tasks.filter(t => t.completed);
            case 'today':
                return this.tasks.filter(t => t.date === today);
            default:
                return this.tasks;
        }
    }

    sortTasks(tasks) {
        const sorted = [...tasks];

        switch (this.currentSort) {
            case 'priority':
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return sorted.sort(
                    (a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]
                );
            case 'name':
                return sorted.sort((a, b) => a.text.localeCompare(b.text));
            default:
                return sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
        }
    }

    renderTasks() {
        const filtered = this.filterTasks();
        const sorted = this.sortTasks(filtered);
        const taskList = document.getElementById('task-list');

        if (sorted.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No tasks found</h3>
                    <p>Add a new task or change filters</p>
                </div>`;
            return;
        }

        taskList.innerHTML = sorted.map(task => `
            <div class="task-item" data-id="${task.id}" draggable="true">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}"
                    onclick="taskManager.toggleTask(${task.id})">
                    ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <div class="task-content">
                    <div class="task-text ${task.completed ? 'completed' : ''}">
                        ${this.escapeHtml(task.text)}
                    </div>
                    <div class="task-meta">
                        <span>${this.formatDate(task.date)}</span>
                        <span class="priority-${task.priority}">
                            ${task.priority}
                        </span>
                    </div>
                </div>
                <div class="task-actions">
                    <button onclick="taskManager.editTask(${task.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="taskManager.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        this.setupDragAndDrop();
    }

    setupDragAndDrop() {
        const taskList = document.getElementById('task-list');
        let dragged = null;

        taskList.querySelectorAll('.task-item').forEach(item => {
            item.addEventListener('dragstart', () => {
                dragged = item;
                item.classList.add('dragging');
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                dragged = null;
                this.saveTasks();
            });
        });

        taskList.addEventListener('dragover', (e) => {
            e.preventDefault();
            const after = this.getDragAfterElement(taskList, e.clientY);
            if (!after) taskList.appendChild(dragged);
            else taskList.insertBefore(dragged, after);
        });
    }

    getDragAfterElement(container, y) {
        const items = [...container.querySelectorAll('.task-item:not(.dragging)')];
        return items.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset, element: child };
            }
            return closest;
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const progress = total ? Math.round((completed / total) * 100) : 0;

        document.getElementById('total-tasks').textContent = total;
        document.getElementById('completed-tasks').textContent = completed;
        document.getElementById('pending-tasks').textContent = pending;
        document.getElementById('progress-percent').textContent = `${progress}%`;
        document.getElementById('progress-fill').style.width = `${progress}%`;
    }

    exportToCSV() {
        if (!this.tasks.length) return;

        const rows = this.tasks.map(t =>
            `"${t.text}",${t.completed ? 'Completed' : 'Pending'},${t.date},${t.priority}`
        );

        const csv = ['Task,Status,Date,Priority', ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'tasks.csv';
        link.click();
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) return 'Today';
        if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    escapeHtml(text) {
        return text.replace(/[&<>"']/g, m =>
            ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])
        );
    }

    showNotification(msg) {
        console.log(msg);
    }
}

const taskManager = new TaskManager();