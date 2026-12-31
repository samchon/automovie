import { EvidenceChecker, type IEvidenceCheckReport, type IEvidenceConfig } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { independentOperations } from "./independentOperations.ts";

const CLAUSES: readonly string[] = [
  "Ownership and demand",
  "Calculation, accuracy and efficiency",
  "Reuse and preparation",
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
  }
  export const callable = (): number => 1;
  export const data = 1;
  export const proxy = new Proxy({ run: (): number => 1 }, {});
}

export namespace ProxyApi {
  export function call(): number {
    return Shapes.proxy.run();
  }
}

function helper(): number {
  return 1;
}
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

function answer(address: string, status: string = "true"): string {
  return [
    `# ${address}`,
    "",
    ...CLAUSES.flatMap((clause) => [
      `## @evidence .agents/skills/contracts/clauses.md#${clause.toLowerCase().replaceAll(", ", "-").replaceAll(" ", "-")}`,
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
    ".agents/skills/contracts/clauses.md",
    `# Clauses\n\n${CLAUSES.map((clause) => `## ${clause}\n`).join("\n")}`,
  );
  write(root, "src/shapes.ts", SHAPES);
}

function mirrorOf(root: string): string {
  const patterns = ["**/*.ts", "!internal/**", "!**/*.test.ts"];
  const operations = independentOperations(root, patterns).map(({ address }) => address);
  assert.ok(operations.length > 0, "fixture has operations");
  return operations.map((address) => answer(address)).join("\n");
}

test("generated and excluded outputs and the independent operation population reconcile", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", mirrorOf(root));
    const baseline: IEvidenceCheckReport = await EvidenceChecker.check(path.join(root, "evidence.config.json"));
    assert.equal(baseline.exitCode, 0, JSON.stringify(baseline.diagnostics));
    assert.equal(baseline.counts.activeClaims, 1);
    const analysis = await EvidenceChecker.analyze(path.join(root, "evidence.config.json"));
    const claim = analysis.graphInput.claims[0]!;
    const operations = independentOperations(root, ["**/*.ts", "!internal/**", "!**/*.test.ts"])
      .map(({ address }) => address).sort();
    const addresses = claim.unitIds.map((unitId) => {
      const sites = claim.inventory.units.find(({ id }) => id === unitId)!.sites;
      const address = claim.inventory.addresses.find((entry) =>
        entry.unitId === unitId && sites.some((site) => site.file === entry.file))!;
      return `${path.relative(root, address.file).replaceAll("\\", "/")}#${address.segments.join(".")}`;
    }).sort();
    assert.deepEqual(addresses, operations);
    assert.ok(operations.some((address) => address.includes("Shapes.Service.prototype.run")));
    assert.ok(operations.some((address) => address.includes("Shapes.Service.make")));
    assert.ok(operations.some((address) => address.includes("Shapes.IReader.onRead")));
    assert.ok(operations.some((address) => address.includes("Shapes.callable")));
    assert.ok(!operations.some((address) => address.includes("Shapes.IReader.length")));
    assert.ok(!operations.some((address) => address.includes("Shapes.data")));
    assert.ok(!operations.some((address) => address.includes("Shapes.proxy")));
    assert.ok(!operations.some((address) => address.includes("hidden")));
    assert.ok(!operations.some((address) => address.includes("helper")));

    // A generated source file is inside the configured scope and needs an answer.
    write(root, "src/generated/output.ts", "export function generated(): number { return 1; }\n");
    const generated = await EvidenceChecker.check(path.join(root, "evidence.config.json"));
    assert.equal(generated.exitCode, 1);
    assert.ok(generated.diagnostics.some(({ code }) => code === "graph-checklist-missing"));
    // A test file is excluded by the configured pattern and needs no answer.
    write(root, "src/shapes.test.ts", "export function fixture(): number { return 1; }\n");
    write(root, "predicate/shapes.md", mirrorOf(root));
    const excluded = await EvidenceChecker.check(path.join(root, "evidence.config.json"));
    assert.equal(excluded.exitCode, 0, JSON.stringify(excluded.diagnostics));
  });
});

test("reports missing, malformed, false, duplicate, excluded and unknown answers separately", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    const base: string = mirrorOf(root);
    const config = path.join(root, "evidence.config.json");
    write(root, "predicate/shapes.md", base);
    assert.equal((await EvidenceChecker.check(config)).exitCode, 0);
    const firstHeading = base.indexOf("# src/shapes.ts#");
    const firstAnswerEnd = base.indexOf("# src/shapes.ts#", firstHeading + 1);
    const firstAnswer = base.slice(firstHeading, firstAnswerEnd === -1 ? undefined : firstAnswerEnd);
    const mutations: readonly [string, string, string][] = [
      ["missing", base.slice(0, firstHeading) + base.slice(firstAnswerEnd), "graph-checklist-missing"],
      ["malformed", base.replace("- satisfied: true", "- satisfied: maybe"), "graph-malformed-satisfaction"],
      ["false", base.replace("- satisfied: true", "- satisfied: false"), "graph-unsatisfied"],
      ["duplicate", base + firstAnswer, "graph-duplicate-evidence"],
      ["excluded", base.replace("## @evidence ", "## @evidenceExclude "), "graph-forbidden-exclusion"],
      ["unknown", base.replace("# src/shapes.ts#Shapes.operation", "# src/shapes.ts#Shapes.lost"), "evidence-files-owner"],
      ["new export", base, "graph-checklist-missing"],
    ];
    for (const [name, text, code] of mutations) {
      write(root, "predicate/shapes.md", text);
      if (name === "new export")
        write(root, "src/shapes.ts", `${SHAPES}\nexport function added(): number { return 2; }\n`);
      const report = await EvidenceChecker.check(config);
      assert.ok(report.exitCode > 0, name);
      assert.ok(report.diagnostics.some((entry) => entry.code === code),
        `${name}: ${JSON.stringify(report.diagnostics.map((entry) => entry.code))}`);
      if (name === "new export") write(root, "src/shapes.ts", SHAPES);
    }
    // Missing mirror and missing clause headings are reported independently.
    fs.rmSync(path.join(root, "predicate/shapes.md"));
    const missingMirror = await EvidenceChecker.check(config);
    assert.ok(missingMirror.exitCode > 0);
    assert.ok(missingMirror.diagnostics.some(({ code }) => code === "evidence-files-empty"));
    write(root, "predicate/shapes.md", base);
    write(root, ".agents/skills/contracts/clauses.md", "# Clauses\n");
    const missingClause = await EvidenceChecker.check(config);
    assert.ok(missingClause.exitCode > 0);
    assert.ok(missingClause.diagnostics.some(({ code }) => code === "graph-empty-reference"));
  });
});

test("a changed helper passes structural evidence while failing an independent consumer expectation", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", mirrorOf(root));
    const config = path.join(root, "evidence.config.json");
    const source = path.join(root, "src/shapes.ts");
    const expected = 1;
    const readOperation = (): number => {
      const text: string = fs.readFileSync(source, "utf8");
      const helper: number = /function helper\(\): number \{\s*return (\d+);/u.exec(text)?.[1] === "1" ? 1 : 2;
      return helper;
    };
    assert.equal(readOperation(), expected);
    assert.equal((await EvidenceChecker.check(config)).exitCode, 0);
    write(root, "src/shapes.ts", SHAPES.replace("function helper(): number {\n  return 1;", "function helper(): number {\n  return 2;"));
    // Structural evidence still passes because the changed helper does not alter addresses or written answers.
    const structural = await EvidenceChecker.check(config);
    assert.equal(structural.exitCode, 0, JSON.stringify(structural.diagnostics));
    // The independent consumer expectation fails, so the satisfied proof is reopened on this revision.
    assert.notEqual(readOperation(), expected);
    write(root, "src/shapes.ts", SHAPES);
    assert.equal(readOperation(), expected);
  });
});

test("an inactive claim requires no answers and keeps an empty active population", async (): Promise<void> => {
  await withWorkspace(async (root): Promise<void> => {
    await prepare(root);
    write(root, "predicate/shapes.md", "");
    const claim = await geometryClaim();
    write(root, "evidence.config.json", JSON.stringify({ claims: [{ ...claim, disabled: true }] }));
    const report = await EvidenceChecker.check(path.join(root, "evidence.config.json"));
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, 0);
  });
});
