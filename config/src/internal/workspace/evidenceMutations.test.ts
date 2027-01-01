import {
  EvidenceChecker,
  type IEvidenceCheckAnalysis,
  type IEvidenceConfig,
} from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { API, type RetainedSourceFile } from "typescript/sync";
import { test } from "vitest";

import { assertionNumbers } from "../../assertions/assertionNumbers.ts";
import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { statementCitationErrors } from "./statementCitationErrors.ts";
import { independentOperations } from "./testSupport/independentOperations/independentOperations.ts";
import { publicEntryOperations } from "./testSupport/independentOperations/publicEntryOperations.ts";
import { reconcileEvidence } from "./testSupport/evidenceReconciliation/reconcileEvidence.ts";

const CLAUSES: readonly string[] = [
  "Ownership and demand",
  "Calculation, accuracy and efficiency",
  "Reuse and preparation",
];

const CLAUSE_FILE = ".agents/skills/contracts/clauses.md";

function clauseSlug(clause: string): string {
  return clause.toLowerCase().replaceAll(", ", "-").replaceAll(" ", "-");
}

const EXPECTED_OPERATIONS: readonly string[] = [
  "src/shapes.ts#ProxyApi.call",
  "src/shapes.ts#Shapes.Derived.prototype.own",
  "src/shapes.ts#Shapes.Derived.prototype.run",
  "src/shapes.ts#Shapes.IReader.onRead",
  "src/shapes.ts#Shapes.IReader.read",
  "src/shapes.ts#Shapes.Service.make",
  "src/shapes.ts#Shapes.Service.prototype.run",
  "src/shapes.ts#Shapes.callable",
  "src/shapes.ts#Shapes.operation",
  "src/shapes.ts#exposedHelper",
];

const SHAPES: string = `export namespace Shapes {
  export function operation(): number {
    return helper();
  }
  export interface IReader {
    read(): number;
    readonly onRead: () => void;
    length: number;
  }
  export class Service {
    public run(): number {
      return 1;
    }
    public static make(): Service {
      return new Service();
    }
    private hidden(): void {}
  }
  export class Derived extends Service {
    public own(): number {
      return 2;
    }
    public run(): number {
      return 3;
    }
  }
  export const callable = (): number => 1;
  export const data = 1;
  export const proxy = new Proxy({ run: (): number => 1 }, {});
  export type ShapeFn = (x: number) => number;
}

export namespace ProxyApi {
  export function call(): number {
    return Shapes.proxy.run();
  }
}

export type ShapeFn = (x: number) => number;
export const registry = { run: (): number => 1 };
export const callableProxy = new Proxy((): number => 4, { apply: () => 5 });

function helper(): number {
  return 1;
}

function disconnected(): number {
  return 9;
}

export { helper as exposedHelper };
`;

function withWorkspace(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "evidence-mutation-"));
  return run(root).finally(() => fs.rmSync(root, { recursive: true, force: true }));
}

function write(root: string, relative: string, text: string): void {
  const full: string = path.join(root, relative);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, "utf8");
}

async function geometryClaim(): Promise<IEvidenceConfig["claims"][number]> {
  const home: string = path.join(findWorkspaceRoot(process.cwd()), "packages", "geometry");
  const config = (await import(pathToFileURL(path.join(home, "evidence.config.ts")).href)).default as IEvidenceConfig;
  return structuredClone(config.claims[0]!);
}

function answer(address: string, status: string = "true", clauses: readonly string[] = CLAUSES): string {
  return [
    `# ${address}`,
    "",
    ...clauses.flatMap((clause) => [
      `## @evidence ${CLAUSE_FILE}#${clauseSlug(clause)}`,
      "",
      "The operation keeps its contract.",
      "",
      `- satisfied: ${status}`,
      "",
    ]),
  ].join("\n");
}

async function prepare(root: string): Promise<void> {
  const claim = await geometryClaim();
  write(root, "evidence.config.json", JSON.stringify({ claims: [claim] }));
  write(
    root,
    CLAUSE_FILE,
    `# Clauses\n\n${CLAUSES.map((clause) => `## ${clause}\n`).join("\n")}`,
  );
  write(root, "src/shapes.ts", SHAPES);
  write(root, "src/index.ts", 'export * from "./shapes";\n');
}

function mirrorOf(): string {
  return EXPECTED_OPERATIONS.map((address) => answer(address)).join("\n");
}

function analyze(root: string): Promise<IEvidenceCheckAnalysis> {
  return EvidenceChecker.analyze(path.join(root, "evidence.config.json"));
}

function reconcile(root: string, analysis: IEvidenceCheckAnalysis) {
  const config = JSON.parse(fs.readFileSync(path.join(root, "evidence.config.json"), "utf8")) as IEvidenceConfig;
  return reconcileEvidence(root, config, analysis);
}

function runOperation(root: string, revision: number): number {
  const url: string = `${pathToFileURL(path.join(root, "src/shapes.ts")).href}?v=${revision}`;
  const script: string = `import(${JSON.stringify(url)}).then((module) => { process.stdout.write(String(module.Shapes.operation())); });`;
  return Number(execFileSync(process.execPath, [
    "--experimental-transform-types",
    "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
    "--input-type=module",
    "-e",
    script,
  ], { encoding: "utf8" }));
}

test("hand-authored operations, entry graph, mirrors and classifications reconcile", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", mirrorOf());
    const folder = independentOperations(root, ["**/*.ts", "!internal/**", "!**/*.test.ts"])
      .map(({ address }) => address).sort();
    assert.deepEqual(folder, [...EXPECTED_OPERATIONS]);
    const entry = publicEntryOperations(root);
    assert.deepEqual(entry.problems, []);
    assert.deepEqual([...entry.operations].sort(), [...EXPECTED_OPERATIONS]);
    assert.equal(entry.entry, "src/index.ts");
    const exposures = new Map(entry.exposures.map((exposure) => [exposure.name, exposure]));
    assert.equal(exposures.get("Shapes")?.kind, "namespace");
    assert.equal(exposures.get("exposedHelper")?.kind, "alias");
    assert.deepEqual(exposures.get("exposedHelper")?.operations, ["src/shapes.ts#exposedHelper"]);
    assert.equal(exposures.get("ShapeFn")?.kind, "type");
    assert.equal(exposures.get("ShapeFn")?.type, true);
    assert.equal(exposures.get("registry")?.kind, "data");
    assert.equal(exposures.get("callableProxy")?.kind, "callable-proxy");
    assert.equal(exposures.get("callableProxy")?.operations.length, 0);

    const analysis = await analyze(root);
    const reconciled = reconcile(root, analysis);
    assert.equal(reconciled.graphClean, true, JSON.stringify(reconciled.graphDiagnostics));
    assert.deepEqual(reconciled.problems, []);
    assert.equal(reconciled.classification.trueAnswers.length, EXPECTED_OPERATIONS.length * CLAUSES.length);
    assert.equal(reconciled.mirrors.owners.length, EXPECTED_OPERATIONS.length);

    // Generated output in the wrong mirror and unexported from the entry is reported explicitly.
    write(root, "src/generated/output.ts", "export function generated(): number { return 1; }\n");
    write(root, "predicate/shapes.md", `${mirrorOf()}\n${answer("src/generated/output.ts#generated")}\n`);
    const wrongMirror = reconcile(root, await analyze(root));
    assert.equal(wrongMirror.graphClean, true, JSON.stringify(wrongMirror.graphDiagnostics));
    assert.ok(wrongMirror.classification.expectedOwners.includes("src/generated/output.ts#generated"));
    assert.ok(wrongMirror.classification.missingOwners.some((line) =>
      line.includes("src/generated/output.ts#generated") && line.includes("not reachable")));
    assert.ok(wrongMirror.classification.mirrorPathMismatches.some((line) =>
      line.includes("predicate/generated/output.md")));
    // A correctly mirrored, reachable generated answer reconciles cleanly.
    write(root, "predicate/shapes.md", mirrorOf());
    write(root, "predicate/generated/output.md", answer("src/generated/output.ts#generated"));
    write(root, "src/index.ts", 'export * from "./shapes";\nexport * from "./generated/output";\n');
    const generated = reconcile(root, await analyze(root));
    assert.equal(generated.graphClean, true, JSON.stringify(generated.graphDiagnostics));
    assert.deepEqual(generated.problems, []);
    fs.rmSync(path.join(root, "predicate/generated/output.md"));
    const missingGenerated = reconcile(root, await analyze(root));
    assert.ok(missingGenerated.classification.missingMirrors.some((line) => line.includes("src/generated/output.ts#generated")));
    fs.rmSync(path.join(root, "src/generated/output.ts"));
    write(root, "src/index.ts", 'export * from "./shapes";\n');
    // A test file is excluded by the configured pattern and needs no answer.
    write(root, "src/shapes.test.ts", "export function fixture(): number { return 1; }\n");
    const excluded = reconcile(root, await analyze(root));
    assert.equal(excluded.graphClean, true, JSON.stringify(excluded.graphDiagnostics));
    assert.ok(!excluded.classification.expectedOwners.some((owner) => owner.includes("shapes.test.ts")));
  });
});

test("mutations are classified and keep complete ordered diagnostics and identities", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    const base: string = mirrorOf();
    const opStart = base.indexOf("# src/shapes.ts#Shapes.operation");
    const opEnd = base.indexOf("\n# src/", opStart + 1);
    const opSection = base.slice(opStart, opEnd === -1 ? undefined : opEnd);
    const clauseStart = opSection.indexOf("## @evidence ");
    const clauseEnd = opSection.indexOf("## @evidence ", clauseStart + 1);
    const missingSection = opSection.slice(0, clauseStart) + opSection.slice(clauseEnd);
    const withOp = (text: string): string => base.replace(opSection, text);
    const mutations: readonly {
      name: string;
      mirror?: string;
      source?: string;
      clause?: string;
      codes: readonly string[];
      check: (classification: ReturnType<typeof reconcile>["classification"]) => string[];
      contains: readonly string[];
    }[] = [
      {
        name: "missing answer",
        codes: ["graph-checklist-missing"],
        mirror: withOp(missingSection),
        check: (c) => c.missingAnswers,
        contains: ["Shapes.operation", "ownership-and-demand"],
      },
      {
        name: "malformed answer",
        codes: ["graph-malformed-satisfaction"],
        mirror: withOp(opSection.replace("- satisfied: true", "- satisfied: maybe")),
        check: (c) => c.malformedAnswers,
        contains: ["Shapes.operation", "ownership-and-demand", "invalid-status"],
      },
      {
        name: "false answer",
        codes: ["graph-unsatisfied"],
        mirror: withOp(opSection.replace("- satisfied: true", "- satisfied: false")),
        check: (c) => c.falseAnswers,
        contains: ["Shapes.operation", "ownership-and-demand", "false"],
      },
      {
        name: "duplicate answer",
        codes: [
          "graph-duplicate-evidence", "graph-duplicate-evidence", "graph-duplicate-evidence",
        ],
        mirror: `${base}\n${opSection}`,
        check: (c) => c.duplicateAnswers,
        contains: ["Shapes.operation", "ownership-and-demand", "2 answers"],
      },
      {
        name: "forbidden exclusion",
        codes: ["graph-forbidden-exclusion", "graph-checklist-missing"],
        mirror: withOp(opSection.replace("## @evidence ", "## @evidenceExclude ")),
        check: (c) => c.forbiddenExclusions,
        contains: ["Shapes.operation", "ownership-and-demand"],
      },
      {
        name: "unknown owner",
        codes: ["inventory-incomplete", "evidence-files-owner"],
        mirror: base.replace("# src/shapes.ts#Shapes.operation", "# src/shapes.ts#Shapes.lost"),
        check: (c) => c.unknownOwners,
        contains: ["Shapes.lost", "predicate/shapes.md"],
      },
      {
        name: "new export",
        codes: ["graph-checklist-missing"],
        source: `${SHAPES}\nexport function added(): number { return 2; }\n`,
        check: (c) => c.missingMirrors,
        contains: ["src/shapes.ts#added", "public geometry functions"],
      },
      {
        name: "renamed export",
        codes: ["inventory-incomplete", "evidence-files-owner"],
        source: SHAPES.replace("export function operation", "export function renamedOperation"),
        check: (c) => c.missingMirrors,
        contains: ["src/shapes.ts#Shapes.renamedOperation", "public geometry functions"],
      },
      {
        name: "removed alias export",
        codes: ["inventory-incomplete", "evidence-files-owner"],
        source: SHAPES.replace("export { helper as exposedHelper };\n", ""),
        check: (c) => c.unknownOwners,
        contains: ["src/shapes.ts#exposedHelper"],
      },
      {
        name: "changed clause anchor",
        codes: [
          ...new Array(10).fill("target-missing-member"),
          ...new Array(10).fill("graph-checklist-missing"),
        ],
        clause: "# Clauses\n\n## Ownership and need\n\n## Calculation, accuracy and efficiency\n\n## Reuse and preparation\n",
        check: (c) => c.unknownAnswers,
        contains: ["ownership-and-demand", "public geometry functions"],
      },
    ];
    for (const mutation of mutations) {
      write(root, "predicate/shapes.md", mutation.mirror ?? base);
      write(root, "src/shapes.ts", mutation.source ?? SHAPES);
      write(root, CLAUSE_FILE, mutation.clause ??
        `# Clauses\n\n${CLAUSES.map((clause) => `## ${clause}\n`).join("\n")}`);
      const analysis = await analyze(root);
      const reconciled = reconcile(root, analysis);
      const found = mutation.check(reconciled.classification);
      assert.ok(found.length > 0, `${mutation.name}: classification ${JSON.stringify(reconciled.classification)}`);
      const joined = found.join("\n");
      for (const fragment of mutation.contains)
        assert.ok(joined.includes(fragment), `${mutation.name}: ${fragment} in ${joined}`);
      assert.equal(analysis.graph.success, false, mutation.name);
      assert.ok(analysis.report.exitCode > 0, mutation.name);
      const diagnostics = analysis.report.diagnostics;
      assert.ok(diagnostics.length > 0, mutation.name);
      assert.deepEqual(diagnostics.map(({ code }) => code), mutation.codes, mutation.name);
      const claimName = "public geometry functions";
      assert.ok(diagnostics.every((entry) => entry.claim === 0 && entry.message.includes(claimName)),
        `${mutation.name}: complete ordered diagnostics claim identity`);
      const diagnosticText = diagnostics.map(({ message }) => message).join("\n");
      for (const fragment of mutation.contains.filter((value) =>
        value.startsWith("ownership") || value.startsWith("excludes")))
        assert.ok(diagnosticText.includes(fragment), `${mutation.name}: diagnostic clause identity ${fragment}\n${diagnosticText}`);
      assert.ok(diagnosticText.includes(claimName), `${mutation.name}: claim name`);
      if (mutation.source !== undefined) write(root, "src/shapes.ts", SHAPES);
      if (mutation.clause !== undefined)
        write(root, CLAUSE_FILE, `# Clauses\n\n${CLAUSES.map((clause) => `## ${clause}\n`).join("\n")}`);
    }
    // Missing mirror and missing clause reference are reported independently.
    fs.rmSync(path.join(root, "predicate/shapes.md"));
    const missingMirror = await analyze(root);
    assert.ok(missingMirror.report.diagnostics.some(({ code }) => code === "evidence-files-empty"));
    write(root, "predicate/shapes.md", base);
    write(root, CLAUSE_FILE, "# Clauses\n");
    const missingClause = await analyze(root);
    assert.ok(missingClause.report.diagnostics.some(({ code }) => code === "graph-empty-reference"));
  });
});

test("a changed helper executes through its consumer while structural evidence stays green", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", mirrorOf());
    assert.equal(runOperation(root, 1), 1);
    assert.equal((await analyze(root)).report.exitCode, 0);
    write(root, "src/shapes.ts", SHAPES.replace(
      "function helper(): number {\n  return 1;",
      "function helper(): number {\n  return 2;",
    ));
    assert.equal(runOperation(root, 2), 2);
    const structural = await analyze(root);
    assert.equal(structural.graph.success, true, JSON.stringify(structural.report.diagnostics));
    assert.equal(structural.report.exitCode, 0);
    const reconciled = reconcile(root, structural);
    assert.equal(reconciled.graphClean, true);
    assert.deepEqual(reconciled.problems, []);
    // A disconnected helper edit changes nothing the consumer returns.
    write(root, "src/shapes.ts", SHAPES.replace(
      "function disconnected(): number {\n  return 9;",
      "function disconnected(): number {\n  return 10;",
    ));
    assert.equal(runOperation(root, 3), 1);
    // Replacing the consumer with a constant hides the helper change; restored helper still yields 1.
    write(root, "src/shapes.ts", SHAPES.replace(
      "  export function operation(): number {\n    return helper();\n  }",
      "  export function operation(): number {\n    return 1;\n  }",
    ).replace(
      "function helper(): number {\n  return 1;",
      "function helper(): number {\n  return 2;",
    ));
    assert.equal(runOperation(root, 4), 1);
    write(root, "src/shapes.ts", SHAPES);
    assert.equal(runOperation(root, 5), 1);
  });
});

test("changed cited test body, renamed case and removed test file are handled independently", async (): Promise<void> => {
  const api = new API({ cwd: process.cwd() });
  try {
    const statement = "## @evidence page.md#clause\n\n`src/shapes.test.ts#operation works`\n\n- satisfied: true\n";
    const before = 'test("operation works", () => { assert.equal(Shapes.operation(), 1); });\n';
    const after = 'test("operation works", () => { assert.equal(Shapes.operation(), 2); });\n';
    assert.deepEqual(await statementCitationErrors(api, statement, () => before), []);
    assert.deepEqual(await statementCitationErrors(api, statement, () => after), []);
    const left: RetainedSourceFile = api.createSourceFile("left.test.ts", before);
    const right: RetainedSourceFile = api.createSourceFile("right.test.ts", after);
    try {
      const patch = "@@ -1,1 +1,1 @@\n-test(\"operation works\", () => { assert.equal(Shapes.operation(), 1); });\n+test(\"operation works\", () => { assert.equal(Shapes.operation(), 2); });\n";
      const changed = assertionNumbers(left.sourceFile, right.sourceFile, patch);
      assert.ok(changed.length > 0, "changed body assertion is tracked");
      assert.ok(changed.some((line) => line.includes("2")));
    } finally {
      left.dispose();
      right.dispose();
    }
    assert.deepEqual(
      await statementCitationErrors(api, statement, () => after.replace("operation works", "operation changed")),
      ["Missing case src/shapes.test.ts#operation works"],
    );
    assert.deepEqual(await statementCitationErrors(api, statement, () => undefined), [
      "Missing test file src/shapes.test.ts",
    ]);
  } finally {
    api.close();
  }
});

test("an inactive claim requires no answers and keeps an empty active population", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", "");
    const claim = await geometryClaim();
    write(root, "evidence.config.json", JSON.stringify({ claims: [{ ...claim, disabled: true }] }));
    const analysis = await analyze(root);
    assert.equal(analysis.report.exitCode, 0, JSON.stringify(analysis.report.diagnostics));
    assert.equal(analysis.report.counts.activeClaims, 0);
    const reconciled = reconcile(root, analysis);
    assert.equal(reconciled.graphClean, true);
    assert.deepEqual(reconciled.classification.inactiveClaims, ["public geometry functions"]);
    assert.deepEqual(reconciled.problems, []);
  });
});
