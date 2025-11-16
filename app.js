let db;
let resultsDataTable = null;
let columns = [];

// -------------------------------
// LABELS
// -------------------------------
const COLUMN_MAP = {
    "all_india_quota_seats_matrix_pg_2025_counselling": "Institute Type",
    "col_2": "Institute",
    "col_3": "Program",
    "col_4": "Quota",
    "col_5": "Open",
    "col_6": "Open PwD",
    "col_7": "General-EWS",
    "col_8": "General-EWS PwD",
    "col_9": "OBC",
    "col_10": "OBC PwD",
    "col_11": "SC",
    "col_12": "SC PwD",
    "col_13": "ST",
    "col_14": "ST PwD",
    "col_15": "TotalSeats"
};

// Only these appear in "Advanced Filters"
const ADVANCED_FIELDS = {
    "all_india_quota_seats_matrix_pg_2025_counselling": "Institute Type",
    "col_2": "Institute",
    "col_3": "Program"
};

// -------------------------------
// INIT
// -------------------------------
async function init() {
    const SQL = await initSqlJs({ locateFile: f => f });

    const res = await fetch("pdf_data.db");
    const buf = await res.arrayBuffer();
    db = new SQL.Database(new Uint8Array(buf));

    const info = db.exec(`PRAGMA table_info(pdf_table)`);
    columns = info[0].values.map(r => r[1]);

    document.getElementById("addFilterBtn")
        .addEventListener("click", () => addFilterRow());

    addFilterRow(true);

    runQuery();
}

// -------------------------------
// ADD FILTER ROW
// -------------------------------
function addFilterRow(isFirst = false) {
    const c = document.getElementById("filters");

    const row = document.createElement("div");
    row.className = "filter-row";

    // FIELD
    const fLabel = document.createElement("label");
    fLabel.textContent = "Field";
    const fSelect = document.createElement("select");
    fSelect.className = "field";

    Object.keys(ADVANCED_FIELDS).forEach(col => {
        const opt = document.createElement("option");
        opt.value = col;
        opt.textContent = ADVANCED_FIELDS[col];
        fSelect.appendChild(opt);
    });

    // VALUE
    const vLabel = document.createElement("label");
    vLabel.textContent = "Value";
    const vSelect = document.createElement("select");
    vSelect.className = "value";

    // REMOVE
    const rem = document.createElement("button");
    rem.type = "button";
    rem.textContent = "Remove";
    rem.className = "btn-remove";
    if (!isFirst) rem.onclick = () => row.remove();
    else rem.disabled = true;

    row.appendChild(fLabel);
    row.appendChild(fSelect);
    row.appendChild(vLabel);
    row.appendChild(vSelect);
    row.appendChild(rem);

    c.appendChild(row);

    fSelect.addEventListener("change", () => loadValues(row));
    loadValues(row);
}

// -------------------------------
// LOAD DISTINCT VALUES
// -------------------------------
function loadValues(row) {
    const field = row.querySelector(".field").value;
    const vSelect = row.querySelector(".value");

    let result = db.exec(`SELECT DISTINCT "${field}" FROM pdf_table ORDER BY "${field}"`);
    vSelect.innerHTML = "";

    const def = document.createElement("option");
    def.value = "";
    def.textContent = "-- Any --";
    vSelect.appendChild(def);

    if (result.length > 0) {
        result[0].values.forEach(v => {
            const opt = document.createElement("option");
            opt.value = v[0];
            opt.textContent = v[0];
            vSelect.appendChild(opt);
        });
    }
}

// -------------------------------
// BUILD WHERE
// -------------------------------
function buildWhere() {
    const rows = document.querySelectorAll(".filter-row");
    let cond = [];
    let params = [];

    rows.forEach(r => {
        const f = r.querySelector(".field").value;
        const v = r.querySelector(".value").value;

        if (v) {
            cond.push(`"${f}" = ?`);
            params.push(v);
        }
    });

    return { cond, params };
}

// -------------------------------
// RUN SEARCH
// -------------------------------
function runQuery() {
    let { cond, params } = buildWhere();

    const cat = document.getElementById("categorySeat").value;
    if (cat) cond.push(`"${cat}" >= 1`);

    let where = cond.length ? "WHERE " + cond.join(" AND ") : "";
    let sql = `SELECT * FROM pdf_table ${where} LIMIT 2000`;

    let result = db.exec(sql, params);
    if (!result.length) {
        if ($.fn.dataTable.isDataTable("#resultsTable")) {
            $('#resultsTable').DataTable().clear().draw();
        }
        return;
    }

    const cols = result[0].columns;
    const rows = result[0].values;

    if ($.fn.dataTable.isDataTable("#resultsTable")) {
        $('#resultsTable').DataTable().clear().destroy();
    }

    const table = document.getElementById("resultsTable");
    table.innerHTML = "";

    // Header
    let thead = "<thead><tr>";
    cols.forEach(c => {
        thead += `<th>${COLUMN_MAP[c] || c}</th>`;
    });
    thead += "</tr></thead>";

    // Body
    let tbody = "<tbody>";
    rows.forEach(r => {
        tbody += "<tr>";
        r.forEach(v => tbody += `<td>${v}</td>`);
        tbody += "</tr>";
    });
    tbody += "</tbody>";

    table.innerHTML = thead + tbody;

    $('#resultsTable').DataTable({
        dom: 'Bfrtip',
        buttons: [
            {
                extend: 'csvHtml5',
                text: 'Download CSV',
                title: 'pg_seats_matrix_filtered'
            }
        ],
        scrollX: true,
        scrollCollapse: true,
        autoWidth: false,
        responsive: false,
        pageLength: 20
    });
}

// -------------------------------
init();
