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
    // Runtime reachability is distinct from a clause host selected by syntax.
    const url = pathToFileURL(path.join(root, "src/shapes.ts")).href;
    const sample = `import(${JSON.stringify(url)}).then(({ Shapes, registry, callableProxy, ProxyApi }) => {
      process.stdout.write(JSON.stringify([
        callableProxy(), registry.run(), ProxyApi.call(), new Shapes.Derived().run(),
        Shapes.Derived.make === Shapes.Service.make, Shapes.Derived.make().run(),
      ]));
    });`;
    assert.deepEqual(JSON.parse(execFileSync(process.execPath, [
      "--experimental-transform-types", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
      "--input-type=module", "-e", sample,
    ], { encoding: "utf8" })), [5, 1, 1, 3, true, 1]);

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
      if (["missing answer", "malformed answer", "false answer", "duplicate answer", "forbidden exclusion"].includes(mutation.name)) {
        const claim = analysis.graphInput.claims[0]!;
        const operation = claim.inventory.addresses.find(({ file, segments }) =>
          path.basename(file) === "shapes.ts" && segments.join(".") === "Shapes.operation");
        assert.ok(operation, mutation.name);
        const hosts = new Map(claim.detachedHostBindings?.map(({ hostId, unitId }) => [hostId, unitId]));
        for (const diagnostic of diagnostics) {
          assert.equal(diagnostic.reference, 0, mutation.name);
          assert.ok(diagnostic.unitId ?? diagnostic.hostId, mutation.name);
          if (diagnostic.hostId) assert.equal(hosts.get(diagnostic.hostId), operation.unitId, mutation.name);
          else assert.equal(diagnostic.unitId, operation.unitId, mutation.name);
        }
        for (const fragment of mutation.contains.filter((value) => value.startsWith("ownership")))
          assert.ok(found.some((row) => row.includes("Shapes.operation") && row.includes(fragment)), mutation.name);
      }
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

test("a merged namespace member requires its actual named value import", async () => {
  await withWorkspace(async (root) => {
    await prepare(root);
    write(root, "src/index.ts", 'export * as Mesh from "./shapes";');
    write(root, "src/bounds.ts", "export function bound() { return 1; }\nexport function other() { return 2; }");
    const inspect = (source: string, shadow = "", member = "face") => {
      write(root, "src/shapes.ts", `${source}
        export function box() { return 0; }
        export namespace box { ${shadow} export const ${member} = selected; }`);
      const entry = publicEntryOperations(root);
      assert.deepEqual(entry.problems, []);
      const mesh = entry.exposures.find((item) => item.name === "Mesh")!;
      assert.ok(mesh.operations.includes("src/shapes.ts#box"));
      assert.ok(!mesh.operations.includes("src/shapes.ts#box.face"));
      return mesh.aliases?.get("box.face");
    };
    const valid = 'import { bound as selected } from "./bounds";';
    assert.equal(inspect(valid), "src/bounds.ts#bound");
    assert.equal(inspect(valid, "const selected = () => 2;"), undefined);
    assert.equal(inspect(valid, "", "sibling"), undefined);
    assert.equal(inspect('import type { bound as selected } from "./bounds";'), undefined);
    assert.equal(inspect('import { type bound as selected } from "./bounds";'), undefined);
    assert.equal(inspect('import { other as selected } from "./bounds";'), "src/bounds.ts#other");
    assert.equal(inspect(valid), "src/bounds.ts#bound");
    write(root, "src/index.ts", 'export * as Mesh from "./surface";');
    write(root, "src/surface.ts", 'export { box } from "./shapes";');
    assert.equal(inspect(valid), "src/bounds.ts#bound");
    assert.equal(inspect('import { other as selected } from "./bounds";'), "src/bounds.ts#other");
    assert.equal(inspect(valid, "const selected = () => 2;"), undefined);
    write(root, "src/surface.ts", 'export type { box } from "./shapes";');
    const forwarded = publicEntryOperations(root);
    assert.deepEqual(forwarded.problems, []);
    const mesh = forwarded.exposures.find((item) => item.name === "Mesh");
    assert.ok(mesh);
    assert.deepEqual(mesh.operations, []);
    assert.equal(mesh.aliases?.has("box.face"), false);
  });
});

test.each([
  ["portalId", "missing"], ["portalId", "false"],
  ["isAmbiguousPortalId", "missing"], ["isAmbiguousPortalId", "false"],
] as const)("portal lookup and ambiguity require separate answers on their own hosts: %s %s", async (member, status) => {
  await withWorkspace(async (root) => {
    await prepare(root);
    write(root, "src/shapes.ts", `export namespace Environment {
      export interface IPrepared {
        readonly portalId: (owner: string, id: string) => string | undefined;
        readonly isAmbiguousPortalId: (id: string) => boolean;
      }
    }`);
    const owners = ["portalId", "isAmbiguousPortalId"].map((name) => "src/shapes.ts#Environment.IPrepared." + name);
    const verify = async () => {
      write(root, "predicate/shapes.md", owners.map((owner) => answer(owner)).join("\n"));
      const result = reconcile(root, await analyze(root));
      assert.equal(result.graphClean, true, JSON.stringify(result.graphDiagnostics));
      assert.deepEqual(result.classification.expectedOwners.slice().sort(), [...owners].sort());
      assert.equal(result.classification.trueAnswers.length, 6);
    };
    await verify();
    const owner = "src/shapes.ts#Environment.IPrepared." + member;
    const missing = status === "missing";
    const damaged = missing ? answer(owner, "true", CLAUSES.slice(1))
      : answer(owner).replace("- satisfied: true", "- satisfied: false");
    write(root, "predicate/shapes.md", owners.map((item) => item === owner ? damaged : answer(item)).join("\n"));
    const analysis = await analyze(root);
    const { classification } = reconcile(root, analysis);
    const target = CLAUSE_FILE + "#ownership-and-demand";
    // A missing answer leaves both the mirror and the checker without a row.
    // A false answer is present in both, with one unsatisfied verdict.
    assert.deepEqual(classification.missingAnswers, missing ? [
      `public geometry functions: ${owner} lacks ${target}`,
      `public geometry functions: checker lacks ${owner}|${target}`,
    ] : []);
    assert.deepEqual(classification.falseAnswers, missing ? [] : [
      `public geometry functions: ${owner} ${target} false in predicate/shapes.md`,
    ]);
    assert.equal(classification.trueAnswers.length, 5);
    assert.equal(analysis.graph.success, false);
    assert.ok(analysis.report.exitCode > 0);
    assert.deepEqual(analysis.report.diagnostics.map(({ code, claim, reference }) => [code, claim, reference]),
      [[missing ? "graph-checklist-missing" : "graph-unsatisfied", 0, 0]]);
    const claim = analysis.graphInput.claims[0]!;
    const operation = claim.inventory.addresses.find(({ file, segments }) =>
      path.basename(file) === "shapes.ts" && "src/shapes.ts#" + segments.join(".") === owner);
    assert.ok(operation);
    const diagnostic = analysis.report.diagnostics[0]!;
    assert.ok(diagnostic.message.includes("ownership-and-demand"), diagnostic.message);
    const unit = diagnostic.hostId
      ? claim.detachedHostBindings?.find((binding) => binding.hostId === diagnostic.hostId)?.unitId
      : diagnostic.unitId;
    assert.equal(unit, operation.unitId);
    await verify();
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
    const changed = runOperation(root, 2);
    assert.equal(changed, 2);
    assert.throws(() => assert.equal(changed, 1), assert.AssertionError);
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

test("type-only forwarding keeps merged interface contracts without publishing value aliases", async () => {
  await withWorkspace(async (root) => {
    await prepare(root);
    write(root, "src/bounds.ts", "export function bound() { return 1; }");
    const contract = "export interface Shapes { read(): number; readonly pose: (t: number) => number; }";
    const members = `export namespace Shapes {
      export interface Prepared { range(): number; }
      export function operation() { return 2; }
      export const compute = () => 3;
      export const alias = bound;
    }`;
    const expected = ["Prepared.range", "pose", "read"].map((name) => "src/shapes.ts#Shapes." + name);
    for (const body of [contract + members, members + contract]) {
      write(root, "src/shapes.ts", 'import { bound } from "./bounds";\n' + body);
      for (const [form, name] of [
        ['export type * from "./shapes";', "Shapes"],
        ['export type * as API from "./shapes";', "API"],
        ['export type { Shapes as API } from "./shapes";', "API"],
        ['export { type Shapes as API } from "./shapes";', "API"],
      ] as const) {
        write(root, "src/intermediate.ts", form);
        write(root, "src/index.ts", `export { ${name} as Contract } from "./intermediate";
          export { Shapes as Live } from "./shapes";`);
        const entry = publicEntryOperations(root);
        assert.deepEqual(entry.problems, []);
        const typed = entry.exposures.find((item) => item.name === "Contract");
        const live = entry.exposures.find((item) => item.name === "Live");
        assert.ok(typed?.type && !typed.value && live?.value);
        assert.deepEqual([...typed.operations].sort(), expected);
        assert.equal(typed.aliases?.size, 0);
        assert.equal(live.aliases?.get("alias"), "src/bounds.ts#bound");
        assert.deepEqual([...live.operations].sort(), [...expected, "src/bounds.ts#bound",
          "src/shapes.ts#Shapes.compute", "src/shapes.ts#Shapes.operation"].sort());
      }
    }
    write(root, "src/index.ts", 'export type * from "./shapes";');
    write(root, "src/shapes.ts", "export namespace Shapes { export interface Prepared { range(): number; } }");
    assert.deepEqual(publicEntryOperations(root).operations, ["src/shapes.ts#Shapes.Prepared.range"]);
    write(root, "src/shapes.ts", "export namespace Shapes { export namespace Prepared { export function range() {} } }");
    assert.deepEqual(publicEntryOperations(root).operations, []);
    const collision = "export namespace Shapes { export function read() { return 2; } }";
    for (const body of [contract + collision, collision + contract]) {
      write(root, "src/shapes.ts", body);
      const conflicted = publicEntryOperations(root);
      assert.deepEqual(conflicted.problems, ["Ambiguous interface and runtime operation: src/shapes.ts#Shapes.read"]);
      assert.deepEqual(conflicted.operations, ["src/shapes.ts#Shapes.pose"]);
    }
  });
});

test("a type-only forwarding path never supplies a runtime operation through a surviving alias", async () => {
  await withWorkspace(async (root) => {
    await prepare(root);
    const contracts = ["src/shapes.ts#Shapes.IReader.onRead", "src/shapes.ts#Shapes.IReader.read"];
    const runtime = "export namespace Shapes { export function operation() { return 1; } }";
    for (const [form, name] of [
      ['export type * from "./shapes";', "Shapes"],
      ['export type * as API from "./shapes";', "API"],
      ['export type { Shapes as API } from "./shapes";', "API"],
      ['export { type Shapes as API } from "./shapes";', "API"],
    ] as const) {
      for (const [source, expected] of [[SHAPES, contracts], [runtime, []]] as const) {
        write(root, "src/shapes.ts", source);
        write(root, "src/index.ts", form + '\nexport { Shapes as Live } from "./shapes";');
        const entry = publicEntryOperations(root);
        assert.deepEqual(entry.problems, []);
        const typed = entry.exposures.find((item) => item.name === name);
        const live = entry.exposures.find((item) => item.name === "Live");
        assert.ok(typed?.type && !typed.value);
        assert.deepEqual([...typed.operations].sort(), expected);
        assert.equal(typed.aliases?.size, 0);
        assert.ok(live?.value);
        assert.ok(live.operations.includes("src/shapes.ts#Shapes.operation"));
        write(root, "src/index.ts", form);
        const isolated = publicEntryOperations(root);
        assert.deepEqual(isolated.problems, []);
        assert.deepEqual(isolated.operations, expected);
      }
    }
  });
});

test("retaining a disabled mirror beside an active claim neither supplies nor invalidates its answers", async () => {
  await withWorkspace(async (root) => {
    await prepare(root);
    const claim = await geometryClaim();
    write(root, "src/archive.ts", "export function archived() { return 2; }");
    write(root, "src/index.ts", 'export * from "./shapes"; export * from "./archive";');
    write(root, "predicate/archive.md", answer("src/archive.ts#archived", "false"));
    write(root, "predicate/shapes.md", mirrorOf());
    write(root, "evidence.config.json", JSON.stringify({ claims: [
      { ...claim, files: ["shapes.ts"], evidenceFiles: ["predicate/shapes.md"] },
      { ...claim, name: "archived", files: ["archive.ts"], evidenceFiles: ["predicate/archive.md"], disabled: true },
    ] }));
    const active = reconcile(root, await analyze(root));
    assert.deepEqual(active.problems, []);
    assert.deepEqual(active.classification.inactiveClaims, ["archived"]);
    assert.deepEqual(active.classification.falseAnswers, []);
    assert.equal(active.classification.trueAnswers.length, EXPECTED_OPERATIONS.length * CLAUSES.length);
    write(root, "predicate/shapes.md", mirrorOf().replace("satisfied: true", "satisfied: false"));
    const refused = reconcile(root, await analyze(root));
    assert.equal(refused.graphClean, false);
    assert.deepEqual(refused.classification.falseAnswers, [
      "public geometry functions: src/shapes.ts#ProxyApi.call " + CLAUSE_FILE + "#ownership-and-demand false in predicate/shapes.md",
    ]);
  });
});

test("an answer for a different reference cannot replace an omitted obligation at the same anchor", async () => {
  await withWorkspace(async (root) => {
    await prepare(root);
    const claim = await geometryClaim();
    const other = ".agents/skills/contracts/other.md";
    const reference = Array.isArray(claim.reference) ? claim.reference[0]! : claim.reference;
    write(root, other, "# Other\n\n## Ownership and demand\n");
    write(root, "src/shapes.ts", "export function operation() { return 1; }");
    write(root, "evidence.config.json", JSON.stringify({
      claims: [{ ...claim, reference: [reference, { ...reference, files: [other] }] }],
    }));
    const first = answer("src/shapes.ts#operation");
    const second = "## @evidence " + other + "#ownership-and-demand\n\nIndependent reference.\n\n- satisfied: true\n";
    write(root, "predicate/shapes.md", first + second);
    const initial = reconcile(root, await analyze(root));
    assert.deepEqual(initial.problems, []);
    assert.equal(initial.classification.trueAnswers.length, 4);
    write(root, "predicate/shapes.md", first + second.replace(other, CLAUSE_FILE));
    const changed = reconcile(root, await analyze(root));
    assert.equal(changed.graphClean, false);
    assert.ok(changed.classification.missingAnswers.some((row) => row.includes(other + "#ownership-and-demand")));
    assert.ok(changed.classification.duplicateAnswers.some((row) => row.includes(CLAUSE_FILE + "#ownership-and-demand")));
  });
});
