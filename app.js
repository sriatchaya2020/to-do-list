const STORAGE_KEY = "daylist.tasks";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#task-list");
const count = document.querySelector("#task-count");
const filters = document.querySelector(".filters");
const clearCompletedButton = document.querySelector("#clear-completed");
const saveStatus = document.querySelector("#save-status");

let tasks = [];
let currentFilter = "all";

function isTask(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    typeof value.completed === "boolean"
  );
}

function load() {
  try {
    const storedTasks = localStorage.getItem(STORAGE_KEY);
    if (storedTasks === null) return;

    const parsedTasks = JSON.parse(storedTasks);
    if (!Array.isArray(parsedTasks) || !parsedTasks.every(isTask)) {
      throw new TypeError("Saved tasks have an invalid format.");
    }

    tasks = parsedTasks;
  } catch (error) {
    console.warn("Could not load saved tasks; starting with an empty list.", error);
    tasks = [];
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (removeError) {
      console.warn("Could not remove invalid saved tasks.", removeError);
    }
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    saveStatus.textContent = "";
    saveStatus.classList.remove("is-error");
  } catch (error) {
    console.error("Could not save tasks to local storage.", error);
    saveStatus.textContent = "Changes could not be saved in this browser.";
    saveStatus.classList.add("is-error");
  }
}

function getVisibleTasks() {
  if (currentFilter === "active") return tasks.filter((task) => !task.completed);
  if (currentFilter === "done") return tasks.filter((task) => task.completed);
  return tasks;
}

function render() {
  const remaining = tasks.filter((task) => !task.completed).length;
  count.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;
  clearCompletedButton.disabled = !tasks.some((task) => task.completed);
  list.replaceChildren();

  const visibleTasks = getVisibleTasks();
  if (visibleTasks.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent =
      tasks.length === 0
        ? "Your list is clear. Add a task to get started."
        : currentFilter === "active"
          ? "No active tasks. Nice work!"
          : currentFilter === "done"
            ? "No completed tasks yet."
            : "No tasks to show.";
    list.append(emptyState);
    return;
  }

  for (const task of visibleTasks) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-complete" : ""}`;
    item.dataset.taskId = task.id;

    const checkbox = document.createElement("input");
    checkbox.className = "task-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as complete`);

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteButton.textContent = "×";

    item.append(checkbox, text, deleteButton);
    list.append(item);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  tasks.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });
  input.value = "";
  currentFilter = "all";
  updateFilterButtons();
  render();
  save();
  input.focus();
});

list.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const deleteButton = event.target.closest('[data-action="delete"]');
  if (!deleteButton) return;

  const item = deleteButton.closest("[data-task-id]");
  if (!item) return;

  tasks = tasks.filter((task) => task.id !== item.dataset.taskId);
  render();
  save();
});

list.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement) || !event.target.matches(".task-checkbox")) return;
  const item = event.target.closest("[data-task-id]");
  if (!item) return;

  const task = tasks.find((candidate) => candidate.id === item.dataset.taskId);
  if (!task) return;
  task.completed = event.target.checked;
  render();
  save();
});

function updateFilterButtons() {
  for (const button of filters.querySelectorAll("[data-filter]")) {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
}

filters.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-filter]");
  if (!button) return;

  currentFilter = button.dataset.filter;
  updateFilterButtons();
  render();
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  render();
  save();
});

load();
render();
