
/* ================================================
   ESCUELA DE MANEJO PARTNERS
   SIMULACROS Y BALOTARIOS

   ARCHIVO: app.js

   VERSIÓN CON IMPRESIÓN Y GUARDADO PDF
================================================ */

// ================================================
// 1. CONFIGURACIÓN GENERAL
// ================================================

// Credenciales de demostración.
// No constituyen un sistema de seguridad real.
const USERNAME = "partners";
const PASSWORD = "20141010";

// Configuración del examen
const EXAM_SIZE = 40;
const EXAM_SECONDS = 40 * 60;
const PASS_SCORE = 35;

const LETTERS = ["a", "b", "c", "d"];

// Categorías disponibles
const CATEGORIES = [
    { id: "AI", name: "A-I" },
    { id: "AIIA", name: "A-IIA" },
    { id: "AIIB", name: "A-IIB" },
    { id: "BIIA", name: "B-IIA" },
    { id: "BIIB", name: "B-IIB" },
    { id: "BIIC", name: "B-IIC" }
];

// ================================================
// 2. BANCOS DE PREGUNTAS
// ================================================

const QUESTION_BANKS =
    window.QUESTION_BANKS || {};

// ================================================
// 3. IDENTIFICAR PANTALLAS
// ================================================

const screens = {
    login: document.getElementById("loginScreen"),
    dashboard: document.getElementById("dashboardScreen"),
    categories: document.getElementById("categoryScreen"),
    exam: document.getElementById("examScreen"),
    reading: document.getElementById("readingScreen"),
    result: document.getElementById("resultScreen")
};

// ================================================
// 4. VARIABLES DEL PROGRAMA
// ================================================

let currentSection = "simulacros";
let currentCategory = "AI";

let examQuestions = [];
let answers = {};
let currentIndex = 0;

let secondsLeft = EXAM_SECONDS;
let timerInterval = null;
let submitted = false;

// ================================================
// 5. FUNCIONES AUXILIARES
// ================================================

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);

    if (element) {
        element.textContent = value;
    }
}

function getCategoryName(categoryId) {
    const category = CATEGORIES.find(
        item => item.id === categoryId
    );

    return category ? category.name : categoryId;
}

/*function getCategoryQuestions(categoryId) {
    const questions = QUESTION_BANKS[categoryId];

    if (!Array.isArray(questions)) {
        return [];
    }

    return questions.filter(question => (
        question &&
        typeof question.question === "string" &&
        question.question.trim() !== "" &&
        Array.isArray(question.options) &&
        question.options.length === 4 &&
        question.options.every(
            option => typeof option === "string"
        ) &&
        LETTERS.includes(
            String(question.answer).toLowerCase()
        )
    ));
}*/
function getCategoryQuestions(categoryId) {

    const questions = QUESTION_BANKS[categoryId];

    if (!Array.isArray(questions)) {
        console.error("Banco no encontrado:", categoryId);
        return [];
    }

    return questions.filter(question => {

        if (!question ||
            typeof question.question !== "string" ||
            !Array.isArray(question.options)) {
            return false;
        }

        // Aceptar preguntas con 2, 3 o 4 alternativas
        if (question.options.length < 2 ||
            question.options.length > 4) {
            return false;
        }

        // Aceptar alternativas con texto o imágenes
        const opcionesValidas = question.options.every(option => {

            if (typeof option === "string") {
                return option.trim() !== "";
            }

            if (option && typeof option === "object") {
                return (
                    typeof option.image === "string" ||
                    typeof option.text === "string"
                );
            }

            return false;
        });

        const respuesta = String(
            question.answer || ""
        ).toLowerCase();

        const indiceRespuesta = LETTERS.indexOf(respuesta);

        return opcionesValidas &&
            indiceRespuesta >= 0 &&
            indiceRespuesta < question.options.length;

    });
}

function getQuestionKey(question, index) {
    return String(index);
}

function createQuestionImage(question, className) {
    if (
        typeof question.image !== "string" ||
        question.image.trim() === ""
    ) {
        return null;
    }

    const image = document.createElement("img");

    image.src = question.image.trim();
    image.alt = "Imagen relacionada con la pregunta";
    image.className = className;
    image.loading = "lazy";

    image.onerror = function () {
        image.style.display = "none";
    };

    return image;
}

// ================================================
// 6. CAMBIAR ENTRE PANTALLAS
// ================================================

function showScreen(name) {
    Object.values(screens).forEach(screen => {
        if (screen) {
            screen.classList.add("hidden");
        }
    });

    const target = screens[name];

    if (!target) {
        console.error("Pantalla no encontrada:", name);
        return;
    }

    target.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "auto"
    });
}

// ================================================
// 7. INICIAR SESIÓN
// ================================================


// ==========================================
// INICIAR SESIÓN
// ACEPTAR MAYÚSCULAS Y MINÚSCULAS
// ==========================================

document.getElementById("loginForm").addEventListener("submit", event => {

    event.preventDefault();

    const username = document.getElementById("username")
        .value.trim().toLowerCase();

    const password = document.getElementById("password").value;

    const error = document.getElementById("loginError");

    if (username === USERNAME && password === PASSWORD) {

        error.textContent = "";

        document.getElementById("loginForm").reset();

        showScreen("dashboard");

    } else {

        error.textContent =
            "Usuario o contraseña incorrectos. Inténtalo nuevamente.";

    }

});


// ================================================
// 8. CERRAR SESIÓN
// ================================================

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
    }

    timerInterval = null;
}

function logout() {
    stopTimer();

    examQuestions = [];
    answers = {};
    currentIndex = 0;
    submitted = false;

    showScreen("login");
}

getElement("logoutButton").addEventListener(
    "click",
    logout
);

getElement("logoutResultButton").addEventListener(
    "click",
    logout
);

// ================================================
// 9. BOTONES DEL PANEL PRINCIPAL
// ================================================

getElement("openSimulacrosButton").addEventListener(
    "click",
    function () {
        openCategories("simulacros");
    }
);

getElement("openBalotariosButton").addEventListener(
    "click",
    function () {
        openCategories("balotarios");
    }
);

// ================================================
// 10. MOSTRAR LAS NUEVE CATEGORÍAS
// ================================================

function openCategories(section) {
    stopTimer();

    currentSection = section;

    setText(
        "categoryTitle",
        section === "simulacros"
            ? "SIMULACROS"
            : "BALOTARIOS"
    );

    renderCategories();

    showScreen("categories");
}

function renderCategories() {
    const container = getElement("categoryGrid");

    container.innerHTML = "";

    CATEGORIES.forEach(category => {
        const questions =
            getCategoryQuestions(category.id);

        const available = questions.length > 0;

        const card = document.createElement("button");
        card.type = "button";
        card.className = "category-card";

        const icon = document.createElement("div");
        icon.className = "category-card-icon";
        icon.textContent =
            currentSection === "simulacros"
                ? "📝"
                : "📚";

        const title = document.createElement("h3");
        title.textContent = "Categoría " + category.name;

        const description = document.createElement("p");

        description.textContent =
            currentSection === "simulacros"
                ? "Examen de conocimientos para licencia " +
                  category.name
                : "Preguntas y respuestas de la categoría " +
                  category.name;

        const status = document.createElement("span");
        status.className = "category-status";

        if (!available) {
            status.classList.add("pending");
            status.textContent =
                "Preguntas pendientes de cargar";

        } else if (
            currentSection === "simulacros" &&
            questions.length < EXAM_SIZE
        ) {
            status.classList.add("pending");
            status.textContent =
                questions.length +
                " preguntas · Se necesitan 40";

        } else {
            status.textContent =
                questions.length +
                " preguntas disponibles";
        }

        card.append(
            icon,
            title,
            description,
            status
        );

        card.addEventListener("click", function () {
            selectCategory(category.id);
        });

        container.appendChild(card);
    });
}

// ================================================
// 11. SELECCIONAR CATEGORÍA
// ================================================

function selectCategory(categoryId) {
    currentCategory = categoryId;

    const questions =
        getCategoryQuestions(categoryId);

    if (questions.length === 0) {
        alert(
            "No hay preguntas cargadas para la categoría " +
            getCategoryName(categoryId)
        );
        return;
    }

    if (currentSection === "simulacros") {
        if (questions.length < EXAM_SIZE) {
            alert(
                "La categoría tiene " +
                questions.length +
                " preguntas. Se necesitan al menos 40."
            );
            return;
        }

        startExam();

    } else {
        renderReadingQuestions();
        showScreen("reading");
    }
}

// ================================================
// 12. VOLVER A LA PORTADA
// ================================================

getElement("backCategoriesButton").addEventListener(
    "click",
    function () {
        showScreen("dashboard");
    }
);

// ================================================
// 13. MOSTRAR BALOTARIOS
// ================================================

function renderReadingQuestions() {
    const questions =
        getCategoryQuestions(currentCategory);

    const container =
        getElement("readingQuestionsContainer");

    container.innerHTML = "";

    setText(
        "readingTitle",
        "BALOTARIO CATEGORÍA " +
        getCategoryName(currentCategory)
    );

    setText(
        "readingCount",
        questions.length + " preguntas disponibles"
    );

    questions.forEach((question, index) => {
        const card = document.createElement("article");
        card.className = "reading-question-card";

        const number = document.createElement("div");
        number.className = "reading-question-number";
        number.textContent =
            "PREGUNTA " +
            String(index + 1).padStart(3, "0");

        const title = document.createElement("h3");
        title.className = "reading-question-title";
        title.textContent = question.question;

        card.append(number, title);

        const image = createQuestionImage(
            question,
            "reading-question-image"
        );

        if (image) {
            card.appendChild(image);
        }

        const optionsContainer =
            document.createElement("div");

        optionsContainer.className = "reading-options";

        question.options.forEach(
            (optionText, optionIndex) => {
                const letter = LETTERS[optionIndex];

                const option = document.createElement("div");
                option.className = "reading-option";

                if (
                    letter ===
                    String(question.answer).toLowerCase()
                ) {
                    option.classList.add("correct");
                }

                const badge = document.createElement("span");
                badge.className = "reading-option-letter";
                badge.textContent =
                    letter.toUpperCase() + ")";

                const text = document.createElement("span");
                text.className = "reading-option-text";
             
if (typeof optionText === "string") {

    text.textContent = optionText;

} else if (optionText && typeof optionText === "object") {

    if (optionText.image) {

        const img = document.createElement("img");

        img.src = optionText.image;
        img.alt = "Imagen de alternativa";
        img.className = "imagen-alternativa";

        text.appendChild(img);

    } else if (optionText.text) {

        text.textContent = optionText.text;

    }

}


                option.append(badge, text);
                optionsContainer.appendChild(option);
            }
        );

        card.appendChild(optionsContainer);
        container.appendChild(card);
    });
}

// ================================================
// 14. VOLVER DESDE BALOTARIOS
// ================================================

getElement("backReadingButton").addEventListener(
    "click",
    function () {
        openCategories("balotarios");
    }
);

getElement("backReadingBottomButton").addEventListener(
    "click",
    function () {
        openCategories("balotarios");
    }
);

// ================================================
// 15. MEZCLAR PREGUNTAS
// ================================================

function shuffle(items) {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

// ================================================
// 16. INICIAR SIMULACRO
// ================================================

function startExam() {
    stopTimer();

    const questions =
        getCategoryQuestions(currentCategory);

    if (questions.length < EXAM_SIZE) {
        alert("No hay suficientes preguntas.");
        openCategories("simulacros");
        return;
    }

    submitted = false;
    answers = {};
    currentIndex = 0;
    secondsLeft = EXAM_SECONDS;

    examQuestions = shuffle(questions)
        .slice(0, EXAM_SIZE);

    setText(
        "examTitle",
        "Simulacro Categoría " +
        getCategoryName(currentCategory)
    );

    setText(
        "questionCategoryTag",
        "Categoría " +
        getCategoryName(currentCategory)
    );

    showScreen("exam");

    renderQuestion();
    renderQuestionGrid();
    updateProgress();
    updateTimer();

    timerInterval = setInterval(function () {
        secondsLeft--;
        updateTimer();

        if (secondsLeft <= 0) {
            finishExam(true);
        }
    }, 1000);
}

// ================================================
// 17. ACTUALIZAR CRONÓMETRO
// ================================================

function updateTimer() {
    const remaining = Math.max(0, secondsLeft);

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    setText(
        "timer",
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0")
    );

    const timer = getElement("timer");

    if (timer && timer.parentElement) {
        timer.parentElement.classList.toggle(
            "warning",
            remaining <= 300
        );
    }
}

// ================================================
// 18. MOSTRAR PREGUNTA DEL SIMULACRO
// ================================================

function renderQuestion() {
    if (!examQuestions.length) return;

    const question = examQuestions[currentIndex];

    setText(
        "questionNumber",
        "PREGUNTA " +
        String(currentIndex + 1).padStart(2, "0") +
        " DE " +
        examQuestions.length
    );

    setText("questionText", question.question);

    // Imagen de la pregunta
    const image = getElement("questionImage");

    if (
        typeof question.image === "string" &&
        question.image.trim() !== ""
    ) {
        image.src = question.image.trim();
        image.style.display = "block";

        image.onerror = function () {
            image.style.display = "none";
        };

    } else {
        image.removeAttribute("src");
        image.style.display = "none";
    }

    // Alternativas
    const options = getElement("optionsContainer");
    options.innerHTML = "";

    const key = getQuestionKey(
        question,
        currentIndex
    );

    const selected = answers[key];

    question.options.forEach(
        (optionText, optionIndex) => {
            const letter = LETTERS[optionIndex];

            const label = document.createElement("label");
            label.className = "option";

            const input = document.createElement("input");
            input.type = "radio";
            input.name = "questionOption";
            input.value = letter;

            input.checked = selected === letter;
            input.disabled = Boolean(selected) || submitted;

            if (selected === letter) {
                label.classList.add("selected");
            }

            if (selected) {
                const correctAnswer =
                    String(question.answer).toLowerCase();

                if (
                    selected === letter &&
                    selected === correctAnswer
                ) {
                    label.classList.add("correct");

                } else if (
                    selected === letter &&
                    selected !== correctAnswer
                ) {
                    label.classList.add("incorrect");

                } else if (letter === correctAnswer) {
                    label.classList.add("correct-answer");
                }
            }

            const badge = document.createElement("span");
            badge.className = "option-letter";
            badge.textContent = letter.toUpperCase();

            const text = document.createElement("span");
            text.className = "option-text";
           
            
if (typeof optionText === "string") {

    text.textContent = optionText;

} else if (optionText && typeof optionText === "object") {

    if (optionText.image) {

        const img = document.createElement("img");

        img.src = optionText.image;
        img.alt = "Imagen de alternativa";
        img.className = "imagen-alternativa";

        text.appendChild(img);

    } else if (optionText.text) {

        text.textContent = optionText.text;

    }

}


            input.addEventListener(
                "change",
                function () {
                    if (submitted || answers[key]) return;

                    answers[key] = letter;

                    renderQuestion();
                    renderQuestionGrid();
                    updateProgress();
                }
            );

            label.append(input, badge, text);
            options.appendChild(label);
        }
    );

    // Retroalimentación inmediata
    if (selected) {
        const feedback = document.createElement("div");
        feedback.className = "answer-feedback";

        const correctAnswer =
            String(question.answer).toLowerCase();

        if (selected === correctAnswer) {
            feedback.classList.add("feedback-correct");
            feedback.textContent =
                "¡Correcto! Muy bien.";

        } else {
            feedback.classList.add("feedback-incorrect");
            feedback.textContent =
                "Respuesta incorrecta. La respuesta correcta es " +
                correctAnswer.toUpperCase() + ".";
        }

        options.appendChild(feedback);
    }

    getElement("previousButton").disabled =
        currentIndex === 0;

    const nextButton = getElement("nextButton");

    nextButton.textContent =
        currentIndex === examQuestions.length - 1
            ? "Última pregunta"
            : "Siguiente →";

    nextButton.disabled =
        currentIndex === examQuestions.length - 1;

    updateProgress();
}

// ================================================
// 19. NAVEGACIÓN DEL SIMULACRO
// ================================================

function previousQuestion() {
    if (currentIndex > 0) {
        currentIndex--;
        renderQuestion();
        renderQuestionGrid();
    }
}

function nextQuestion() {
    if (currentIndex < examQuestions.length - 1) {
        currentIndex++;
        renderQuestion();
        renderQuestionGrid();
    }
}

getElement("previousButton").addEventListener(
    "click",
    previousQuestion
);

getElement("nextButton").addEventListener(
    "click",
    nextQuestion
);

// ================================================
// 20. CUADRÍCULA DE PREGUNTAS
// ================================================

function renderQuestionGrid() {
    const grid = getElement("questionGrid");
    grid.innerHTML = "";

    examQuestions.forEach((question, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = index + 1;

        if (index === currentIndex) {
            button.classList.add("current");
        }

        const key = getQuestionKey(question, index);

        if (answers[key]) {
            button.classList.add("answered");
        }

        button.setAttribute(
            "aria-label",
            "Ir a la pregunta " + (index + 1)
        );

        button.addEventListener(
            "click",
            function () {
                currentIndex = index;
                renderQuestion();
                renderQuestionGrid();
            }
        );

        grid.appendChild(button);
    });
}

// ================================================
// 21. ACTUALIZAR PROGRESO
// ================================================

function updateProgress() {
    const answered = Object.keys(answers).length;
    const total = examQuestions.length;

    setText("answeredCount", answered);

    const percent = total > 0
        ? (answered / total) * 100
        : 0;

    getElement("progressBar").style.width =
        percent + "%";
}

// ================================================
// 22. FINALIZAR SIMULACRO
// ================================================

getElement("finishButton").addEventListener(
    "click",
    function () {
        finishExam(false);
    }
);

getElement("finishTopButton").addEventListener(
    "click",
    function () {
        finishExam(false);
    }
);

function finishExam(timeExpired = false) {
    if (submitted) return;

    if (!timeExpired) {
        const confirmFinish = confirm(
            "¿Deseas finalizar el simulacro?"
        );

        if (!confirmFinish) return;
    }

    submitted = true;
    stopTimer();
    calculateResults();
}

// ================================================
// 23. CALCULAR RESULTADOS
// ================================================

function calculateResults() {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    examQuestions.forEach((question, index) => {
        const key = getQuestionKey(question, index);
        const selected = answers[key];

        if (!selected) {
            unanswered++;

        } else if (
            selected ===
            String(question.answer).toLowerCase()
        ) {
            correct++;

        } else {
            incorrect++;
        }
    });

    const passed = correct >= PASS_SCORE;

    setText(
        "resultCategory",
        "Categoría " +
        getCategoryName(currentCategory)
    );

    setText("correctCount", correct);
    setText("incorrectCount", incorrect);
    setText("unansweredCount", unanswered);

    setText(
        "resultScore",
        correct + " / " + examQuestions.length
    );

    setText(
        "resultTitle",
        passed ? "¡APROBADO!" : "NO APROBADO"
    );

    setText(
        "resultMessage",
        passed
            ? "Felicitaciones. Alcanzaste el puntaje mínimo establecido para este simulacro."
            : "Continúa practicando y revisa tus respuestas incorrectas."
    );

    const approvalImage = getElement("approvalImage");

    approvalImage.src = passed
        ? "imagen/aprobado.png"
        : "imagen/desaprobado.png";

    approvalImage.style.display = "block";

    approvalImage.onerror = function () {
        approvalImage.style.display = "none";
    };

    renderReview();
    showScreen("result");
}

// ================================================
// 24. REVISIÓN DE RESPUESTAS
// ================================================

function renderReview() {
    const container = getElement("reviewContainer");
    container.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = "Revisión de respuestas";
    container.appendChild(heading);

    examQuestions.forEach((question, index) => {
        const key = getQuestionKey(question, index);
        const selected = answers[key];

        const correctAnswer =
            String(question.answer).toLowerCase();

        // Mostrar incorrectas y no respondidas
        if (selected === correctAnswer) {
            return;
        }

        const card = document.createElement("article");
        card.className = "review-card";

        const title = document.createElement("h3");
        title.textContent =
            "Pregunta " + (index + 1) +
            ": " + question.question;

        card.appendChild(title);

        const image = createQuestionImage(
            question,
            "review-question-image"
        );

        if (image) {
            card.appendChild(image);
        }

        const selectedText = document.createElement("p");

        if (selected) {
            const selectedIndex = LETTERS.indexOf(selected);

            selectedText.textContent =
                "Tu respuesta: " +
                selected.toUpperCase() +
                ") " +
                question.options[selectedIndex];

        } else {
            selectedText.textContent =
                "Tu respuesta: Sin responder";
        }

        const correctIndex =
            LETTERS.indexOf(correctAnswer);

        const correctText = document.createElement("p");

        correctText.textContent =
            "Respuesta correcta: " +
            correctAnswer.toUpperCase() +
            ") " +
            question.options[correctIndex];

        correctText.style.color = "#17865b";
        correctText.style.fontWeight = "700";

        card.append(selectedText, correctText);
        container.appendChild(card);
    });

    if (container.children.length === 1) {
        const message = document.createElement("p");

        message.textContent =
            "¡Excelente! No tienes respuestas incorrectas.";

        message.className = "empty-state";
        container.appendChild(message);
    }
}

// ================================================
// 25. NUEVO SIMULACRO
// ================================================

getElement("newExamButton").addEventListener(
    "click",
    function () {
        startExam();
    }
);

// ================================================
// 26. REGRESAR AL INICIO
// ================================================

getElement("backDashboardButton").addEventListener(
    "click",
    function () {
        stopTimer();
        showScreen("dashboard");
    }
);

// ================================================
// 27. IMPRESIÓN PDF - FUNCIONES AUXILIARES
// ================================================

// Evita interpretar textos de preguntas como HTML.
function pdfEscapar(valor) {
    return String(valor ?? "").replace(
        /[&<>"']/g,
        caracter => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[caracter])
    );
}

// Convierte las rutas de imágenes en direcciones
// que pueden utilizarse en la vista de impresión.
function pdfImagenUrl(ruta) {
    if (
        typeof ruta !== "string" ||
        ruta.trim() === ""
    ) {
        return "";
    }

    try {
        const url = new URL(
            ruta.trim(),
            window.location.href
        );

        if (
            url.protocol !== "http:" &&
            url.protocol !== "https:"
        ) {
            return "";
        }

        return pdfEscapar(url.href);

    } catch (error) {
        return "";
    }
}

// ================================================
// 28. FORMATO DE UNA PREGUNTA PARA PDF
// ================================================

function pdfPregunta(
    pregunta,
    indice,
    respuestaMarcada = "",
    esResultado = false
) {
    const correcta =
        String(pregunta.answer).toLowerCase();

    const marcada =
        String(respuestaMarcada || "").toLowerCase();

    let estado = "";

    if (esResultado) {
        estado = !marcada
            ? "SIN RESPONDER"
            : marcada === correcta
                ? "CORRECTA"
                : "INCORRECTA";
    }

    const imagenUrl = pdfImagenUrl(pregunta.image);

    const imagenHtml = imagenUrl
        ? `<img class="pdf-imagen"
                src="${imagenUrl}"
                alt="Imagen de pregunta ${indice + 1}">`
        : "";

    const opcionesHtml = pregunta.options.map(
        (opcion, posicion) => {
            const letra = LETTERS[posicion];

            const esCorrecta = letra === correcta;
            const esMarcada =
                esResultado && letra === marcada;

            const clases = [
                esCorrecta ? "pdf-correcta" : "",
                esMarcada ? "pdf-marcada" : ""
            ].join(" ");

            let etiqueta = "";

            if (esCorrecta) {
                etiqueta += " — RESPUESTA CORRECTA";
            }

            if (esMarcada) {
                etiqueta += " — TU RESPUESTA";
            }

            return `
                <li class="${clases}">
                    <strong>
                        ${letra.toUpperCase()})
                    </strong>

                    ${pdfEscapar(opcion)}

                    <strong>
                        ${etiqueta}
                    </strong>
                </li>
            `;
        }
    ).join("");

    return `
        <article class="pdf-pregunta">

            <h3>
                Pregunta ${indice + 1}

                ${estado
                    ? `<span class="pdf-estado">${estado}</span>`
                    : ""}
            </h3>

            <p class="pdf-enunciado">
                ${pdfEscapar(pregunta.question)}
            </p>

            ${imagenHtml}

            <ul class="pdf-opciones">
                ${opcionesHtml}
            </ul>

        </article>
    `;
}

// ================================================
// 29. CREAR VENTANA PARA IMPRIMIR
// ================================================

function abrirVistaPDF(titulo, contenido) {
    const ventana = window.open("", "_blank");

    if (!ventana) {
        alert(
            "Permite las ventanas emergentes " +
            "para imprimir o guardar el PDF."
        );
        return;
    }

    const logo = pdfImagenUrl("imagen/logo.png");

    const documento = `
<!DOCTYPE html>
<html lang="es">

<head>
<meta charset="UTF-8">

<meta name="viewport"
      content="width=device-width, initial-scale=1">

<title>${pdfEscapar(titulo)}</title>

<style>
* {
    box-sizing: border-box;
}

body {
    margin: 0;
    background: #edf1f6;
    color: #18263b;
    font-family: Arial, sans-serif;
    font-size: 13px;
    line-height: 1.5;
}

.barra-imprimir {
    background: #15315d;
    color: white;
    padding: 16px;
    text-align: center;
}

.barra-imprimir button {
    background: white;
    color: #15315d;
    border: 0;
    padding: 12px 22px;
    border-radius: 8px;
    font-weight: bold;
    cursor: pointer;
}

.barra-imprimir p {
    margin: 8px 0 0;
}

.documento {
    max-width: 900px;
    margin: 24px auto;
    padding: 30px 38px;
    background: white;
    box-shadow: 0 4px 20px #0002;
}

.pdf-encabezado {
    display: flex;
    align-items: center;
    gap: 18px;
    padding-bottom: 14px;
    border-bottom: 3px solid #2459d3;
}

.pdf-encabezado img {
    width: 105px;
    max-height: 75px;
    object-fit: contain;
}

.pdf-encabezado strong {
    font-size: 19px;
}

.pdf-encabezado p {
    margin: 4px 0;
    color: #56667a;
}

h1 {
    text-align: center;
    font-size: 22px;
    margin: 24px 0 10px;
}

h2 {
    font-size: 17px;
    margin: 20px 0 12px;
}

.pdf-subtitulo {
    text-align: center;
    color: #58697e;
    margin-bottom: 22px;
}

.pdf-resumen {
    background: #f0f5ff;
    padding: 15px;
    margin-bottom: 18px;
    border: 1px solid #bdd0f2;
    border-radius: 8px;
}

.pdf-resumen p {
    margin: 5px 0;
}

.pdf-pregunta {
    padding: 13px 15px;
    margin: 13px 0;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    break-inside: avoid;
    page-break-inside: avoid;
}

.pdf-pregunta h3 {
    color: #173b78;
    font-size: 14px;
    margin: 0 0 8px;
}

.pdf-enunciado {
    font-weight: bold;
    white-space: pre-wrap;
}

.pdf-opciones {
    list-style: none;
    padding: 0;
    margin: 8px 0 0;
}

.pdf-opciones li {
    padding: 6px 8px;
    margin: 3px 0;
}

.pdf-opciones li.pdf-correcta {
    background: #e8f7ec;
    border-left: 3px solid #168247;
}

.pdf-opciones li.pdf-marcada:not(.pdf-correcta) {
    background: #fff0ed;
    border-left: 3px solid #d14e46;
}

.pdf-imagen {
    display: block;
    max-width: 100%;
    max-height: 220px;
    object-fit: contain;
    margin: 12px 0;
}

.pdf-estado {
    font-size: 10px;
    background: #e9edf4;
    border-radius: 4px;
    padding: 4px 6px;
    margin-left: 6px;
}

.pdf-pie {
    margin-top: 24px;
    color: #6a7686;
    font-size: 10px;
}

@page {
    size: A4;
    margin: 14mm;
}

@media print {
    body {
        background: white;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
    }

    .barra-imprimir {
        display: none !important;
    }

    .documento {
        max-width: none;
        margin: 0;
        padding: 0;
        box-shadow: none;
    }
}

@media screen and (max-width: 650px) {
    .documento {
        margin: 8px;
        padding: 18px;
    }

    .pdf-encabezado strong {
        font-size: 15px;
    }

    .barra-imprimir button {
        width: 100%;
    }
}
</style>

</head>

<body>

<div class="barra-imprimir">

    <button
        type="button"
        onclick="window.print()">

        🖨️ Imprimir / Guardar PDF

    </button>

    <p>
        Selecciona "Guardar como PDF"
        en el destino de impresión.
    </p>

</div>

<main class="documento">

    <header class="pdf-encabezado">

        <img
            src="${logo}"
            alt="Logo PARTNERS">

        <div>
            <strong>
                ESCUELA DE MANEJO PARTNERS
            </strong>

            <p>¡Aprobamos Contigo!</p>
        </div>

    </header>

    ${contenido}

    <p class="pdf-pie">
        Documento generado desde la plataforma
        de práctica PARTNERS.
        Verifica la vigencia y oficialidad
        de cada banco de preguntas.
    </p>

</main>

</body>
</html>
    `;

    ventana.document.open();
    ventana.document.write(documento);
    ventana.document.close();
    ventana.focus();
}

// ================================================
// 30. IMPRIMIR BALOTARIO
// ================================================

function imprimirBalotario() {
    const preguntas =
        getCategoryQuestions(currentCategory);

    if (!preguntas.length) {
        alert("No hay preguntas para imprimir.");
        return;
    }

    const fecha =
        new Date().toLocaleDateString("es-PE");

    const titulo =
        "PARTNERS_Balotario_" +
        getCategoryName(currentCategory);

    const contenido = `
        <h1>
            BALOTARIO - CATEGORÍA
            ${pdfEscapar(getCategoryName(currentCategory))}
        </h1>

        <p class="pdf-subtitulo">
            ${preguntas.length} preguntas disponibles
            · Fecha: ${pdfEscapar(fecha)}
        </p>

        ${preguntas.map(
            (pregunta, indice) =>
                pdfPregunta(pregunta, indice)
        ).join("")}
    `;

    abrirVistaPDF(titulo, contenido);
}

// ================================================
// 31. IMPRIMIR RESULTADOS DEL SIMULACRO
// ================================================

function imprimirResultados() {
    if (!submitted || !examQuestions.length) {
        alert(
            "Primero finaliza un simulacro " +
            "para imprimir sus resultados."
        );
        return;
    }

    let correctas = 0;
    let incorrectas = 0;
    let sinResponder = 0;

    const detalle = examQuestions.map(
        (pregunta, indice) => {
            // MISMA CLAVE UTILIZADA POR EL EXAMEN.
            const clave =
                getQuestionKey(pregunta, indice);

            const marcada = answers[clave];

            const correcta =
                String(pregunta.answer).toLowerCase();

            if (!marcada) {
                sinResponder++;

            } else if (
                marcada.toLowerCase() === correcta
            ) {
                correctas++;

            } else {
                incorrectas++;
            }

            return pdfPregunta(
                pregunta,
                indice,
                marcada,
                true
            );
        }
    ).join("");

    const aprobado = correctas >= PASS_SCORE;

    const fecha =
        new Date().toLocaleString("es-PE");

    const titulo =
        "PARTNERS_Resultado_" +
        getCategoryName(currentCategory);

    const contenido = `
        <h1>
            RESULTADOS DEL SIMULACRO
        </h1>

        <p class="pdf-subtitulo">
            Categoría
            ${pdfEscapar(getCategoryName(currentCategory))}
            · Fecha: ${pdfEscapar(fecha)}
        </p>

        <div class="pdf-resumen">

            <p>
                <strong>
                    Puntaje:
                    ${correctas} / ${examQuestions.length}
                </strong>
            </p>

            <p>
                <strong>
                    Estado:
                    ${aprobado
                        ? "APROBADO"
                        : "NO APROBADO"}
                </strong>
            </p>

            <p>
                Correctas: ${correctas}
                · Incorrectas: ${incorrectas}
                · Sin responder: ${sinResponder}
            </p>

        </div>

        <h2>
            Detalle de las
            ${examQuestions.length} preguntas
        </h2>

        ${detalle}
    `;

    abrirVistaPDF(titulo, contenido);
}

// ================================================
// 32. ACTIVAR LOS BOTONES DE IMPRESIÓN
// ================================================

const botonImprimirBalotario =
    getElement("printReadingButton");

if (botonImprimirBalotario) {
    botonImprimirBalotario.addEventListener(
        "click",
        imprimirBalotario
    );
}

const botonImprimirResultados =
    getElement("printResultButton");

if (botonImprimirResultados) {
    botonImprimirResultados.addEventListener(
        "click",
        imprimirResultados
    );
}

// ================================================
// 33. INICIALIZAR LA APLICACIÓN
// ================================================

console.log(
    "Escuela de Manejo PARTNERS - Aplicación iniciada"
);

console.log(
    "Categorías configuradas:",
    CATEGORIES.map(category => category.name)
);

CATEGORIES.forEach(category => {
    const questions =
        getCategoryQuestions(category.id);

    console.log(
        "Categoría " +
        category.name +
        ": " +
        questions.length +
        " preguntas disponibles"
    );
});

showScreen("login");

// ================================================
// FIN DE app.js
// ESCUELA DE MANEJO PARTNERS
// ================================================
