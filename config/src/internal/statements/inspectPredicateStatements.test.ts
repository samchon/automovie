import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EvidenceChecker, type IEvidenceCheckAnalysis, type IEvidenceGraphClaim, type IEvidenceInventory } from "@wrtnlabs/evidence";
import { afterEach, describe, it } from "vitest";

import { inspectPredicateStatements } from "./inspectPredicateStatements";

const PRIMITIVE: string = "packages/motions/src/primitives/gesture/AutoMovieMotionPrimitiveWave.ts#AutoMovieMotionPrimitiveWave.wave";
const TEMPLATE: string = "packages/motions/src/templates/gesture/AutoMovieMotionTemplateWave.ts#AutoMovieMotionTemplateWave.wave";
const MODEL: string = "packages/archetypes/src/models/furniture/AutoMovieArchetypeChair.ts#AutoMovieArchetypeChair.create";
const ENVIRONMENT: string = "packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create";

const SOURCES: Record<string, string> = {
  "packages/motions/src/primitives/gesture/AutoMovieMotionPrimitiveWave.ts": [
    "/** Motion primitives. */",
    "export namespace AutoMovieMotionPrimitiveWave {",
    "  /** Declares a wave. */",
    "  export function wave(): object { return { kind: \"wave\" }; }",
    "}",
    "",
  ].join("\n"),
  "packages/motions/src/templates/gesture/AutoMovieMotionTemplateWave.ts": [
    "/** Motion templates. */",
    "export namespace AutoMovieMotionTemplateWave {",
    "  /** Composes a wave. */",
    "  export function wave(): object { return { primitives: [] }; }",
    "}",
    "",
  ].join("\n"),
  "packages/archetypes/src/models/furniture/AutoMovieArchetypeChair.ts": [
    "/** Chair family. */",
    "export namespace AutoMovieArchetypeChair {",
    "  /** Declares a chair. */",
    "  export function create(height: number): object { return { kind: \"chair\", height }; }",
    "}",
    "",
  ].join("\n"),
  "packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts": [
    "/** Environment declarations. */",
    "export namespace AutoMovieArchetypeEnvironment {",
    "  /** Declares a layout. */",
    "  export function create(): object { return { kind: \"layout\" }; }",
    "}",
    "",
  ].join("\n"),
  "packages/archetypes/src/internal/chair/declareSeat.ts": "export function declareSeat(): void {}\n",
  "packages/archetypes/src/executable/capture.ts": "export function capture(): void {}\n",
};

let root: string | undefined;

afterEach((): void => {
  if (root !== undefined) fs.rmSync(root, { recursive: true, force: true });
  root = undefined;
});

describe("predicate statements", () => {
  it("enrolls the functions of every claim", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check(statements(), "motions");
    assert.equal(analysis.graphInput.claims.length, 2);
    assert.deepEqual(enrolled(analysis, 0), ["AutoMovieMotionPrimitiveWave.wave"]);
    assert.deepEqual(enrolled(analysis, 1), ["AutoMovieMotionTemplateWave.wave"]);
  });

  it("refuses an empty predicate folder as incomplete", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({}, "motions");
    assert.equal(analysis.report.exitCode, 2);
    assert.ok(codes(analysis).includes("evidence-files-empty"), codes(analysis).join());
  });

  it("accepts truthful statements answering every selected clause", async (): Promise<void> => {
    const motions: IEvidenceCheckAnalysis = await check(statements(), "motions");
    assert.equal(motions.report.exitCode, 0, codes(motions).join());
    assert.deepEqual(inspectPredicateStatements(motions, path.join(root!, "packages/motions")), []);

    const archetypes: IEvidenceCheckAnalysis = await check(statements(), "archetypes");
    assert.equal(archetypes.report.exitCode, 0, codes(archetypes).join());
    assert.deepEqual(inspectPredicateStatements(archetypes, path.join(root!, "packages/archetypes")), []);
  });

  it("refuses a statement missing a selected contract clause", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      [document(PRIMITIVE)]: statement(PRIMITIVE, [
        ["primitives", "motion-compiler-boundary", "The primitive declares only the wave outcome."],
      ]),
    }, "motions");
    assert.equal(analysis.report.exitCode, 1);
    assert.ok(codes(analysis).includes("graph-checklist-missing"), codes(analysis).join());
  });

  it("refuses an exclusion in place of a statement", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      [document(TEMPLATE)]: `${heading(TEMPLATE)}\n## @evidenceExclude .agents/skills/contracts/templates.md#primitive-composition\n\nNot applicable.\n`,
    }, "motions");
    assert.equal(analysis.report.exitCode, 1);
  });

  it("refuses a statement of a function outside the claims", async (): Promise<void> => {
    const seat: string = "packages/archetypes/src/internal/chair/declareSeat.ts#declareSeat";
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      "packages/archetypes/predicate/models/internal/declareSeat.md": statement(seat, [
        ["models", "model-compiler-boundary", "The helper is not a model family."],
        ["models", "no-hidden-calculation", "The helper calculates nothing hidden."],
        ["models", "feature-promise-test", "The internal helper has no public SDK model contract."],
      ]),
    }, "archetypes");
    assert.equal(analysis.report.exitCode, 2);
  });

  it("finds statements written in source instead of a predicate document", async (): Promise<void> => {
    ensureRoot();
    const file: string = "packages/motions/src/primitives/gesture/AutoMovieMotionPrimitiveWave.ts";
    write({
      [file]: SOURCES[file]!.replace(
        "  /** Declares a wave. */",
        [
          "  /**",
          "   * Declares a wave.",
          "   *",
          "   * @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary The function declares a wave.",
          "   */",
        ].join("\n"),
      ),
    });
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      [document(PRIMITIVE)]: statement(PRIMITIVE, [
        ["primitives", "no-hidden-calculation", "Its call path reaches no moved or renamed calculation and only genuine compiler service."],
        ["primitives", "feature-promise-test", "The wave primitive test checks the compiled pose and refusal through the public SDK."],
      ]),
    }, "motions");
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, path.join(root!, "packages/motions"));
    assert.ok(problems.some((problem: string): boolean => problem.includes("in the source")), problems.join("\n"));
  });

  it("finds one text repeated for two functions", async (): Promise<void> => {
    const repeated: string = "The call path contains no hidden calculation.";
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      [document(PRIMITIVE)]: statement(PRIMITIVE, [
        ["primitives", "motion-compiler-boundary", "The primitive declares the wave outcome."],
        ["primitives", "no-hidden-calculation", repeated],
        ["primitives", "feature-promise-test", "The wave primitive suite checks compiled arm motion through the public SDK."],
      ]),
      [document(TEMPLATE)]: statement(TEMPLATE, [
        ["templates", "primitive-composition", "The template combines only primitives."],
        ["templates", "no-hidden-calculation", repeated],
        ["templates", "feature-promise-test", "The wave template suite checks composed step order through the public SDK."],
      ]),
    }, "motions");
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, path.join(root!, "packages/motions"));
    assert.ok(problems.some((problem: string): boolean => problem.includes("repeats")), problems.join("\n"));
  });
});

function ensureRoot(): string {
  if (root !== undefined) return root;
  root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-predicate-")));
  fs.symlinkSync(path.resolve(__dirname, "../../../../node_modules"), path.join(root, "node_modules"), "junction");
  write(SOURCES);
  for (const name of ["motions", "archetypes"] as const) {
    const source: string = path.resolve(__dirname, "../../../..", "packages", name);
    const target: string = path.join(root, "packages", name);
    const folders: string[] = name === "motions" ? ["primitives", "templates"] : ["models", "environments"];
    const claims: object[] = folders.map((folder: string): object => ({
      name: folder,
      type: "typescript",
      root: "src",
      files: [`${folder}/**/*.ts`, "!**/*.test.ts"],
      symbol: "function",
      evidenceFiles: [`predicate/${folder}/**/*.md`],
      reference: {
        type: "markdown",
        files: [`.agents/skills/contracts/${folder}.md`],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    }));
    fs.writeFileSync(path.join(target, "evidence.config.ts"), `export default ${JSON.stringify({ claims })};\n`);
    fs.cpSync(
      path.join(source, ".agents/skills/contracts"),
      path.join(target, ".agents/skills/contracts"),
      { recursive: true },
    );
  }
  return root;
}

async function check(documents: Record<string, string>, owner: "motions" | "archetypes"): Promise<IEvidenceCheckAnalysis> {
  ensureRoot();
  write(documents);
  return EvidenceChecker.analyze(path.join(root!, "packages", owner, "evidence.config.ts"));
}

function write(files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    const location: string = path.join(root!, file);
    fs.mkdirSync(path.dirname(location), { recursive: true });
    fs.writeFileSync(location, text);
  }
}

function statements(): Record<string, string> {
  return {
    [document(PRIMITIVE)]: statement(PRIMITIVE, [
      ["primitives", "motion-compiler-boundary", "The primitive declares only the wave outcome; the compiler computes the pose."],
      ["primitives", "no-hidden-calculation", "Its call path reaches no moved or renamed calculation and only genuine compiler service."],
      ["primitives", "feature-promise-test", "The wave primitive test checks the compiled outcome, options and refusals through the public SDK."],
    ]),
    [document(TEMPLATE)]: statement(TEMPLATE, [
      ["templates", "primitive-composition", "The template combines only motion primitives."],
      ["templates", "no-hidden-calculation", "Its call path hides no old calculation behind a compiler or internal folder."],
      ["templates", "feature-promise-test", "The wave template test checks step order, continuity and option effects through the public SDK."],
    ]),
    [document(MODEL)]: statement(MODEL, [
      ["models", "model-compiler-boundary", "The family declares its chair dimensions and lets the Model compiler build geometry."],
      ["models", "no-hidden-calculation", "Its call path keeps no moved or renamed helper calculation."],
      ["models", "feature-promise-test", "The chair model test checks dimensions, refusals and shared model laws through the public SDK."],
    ]),
    [document(ENVIRONMENT)]: statement(ENVIRONMENT, [
      ["environments", "environment-compiler-boundary", "The function declares layout data and leaves layout calculation to the Environment compiler."],
      ["environments", "no-hidden-calculation", "Its call path keeps no hidden calculation in a compiler or internal folder."],
      ["environments", "feature-promise-test", "The environment layout test checks placement, passages, support and refusals through the public SDK."],
    ]),
  };
}

function document(address: string): string {
  const [file, accessor]: [string, string] = address.split("#") as [string, string];
  const [, owner, rest]: RegExpExecArray = /^packages\/([^/]+)\/src\/(.+)\.ts$/.exec(file)!;
  if (owner === "motions") {
    const folder: string = rest.startsWith("primitives/") ? "primitives" : "templates";
    const relative: string = rest.replace(/^(?:primitives|templates)\//, "");
    return `packages/${owner}/predicate/${folder}/${relative}/${accessor}.md`;
  }
  const folder: string = rest.startsWith("environments/") ? "environments" : "models";
  const relative: string = rest.replace(/^(?:models|environments)\//, "");
  return `packages/${owner}/predicate/${folder}/${relative}/${accessor}.md`;
}

function heading(address: string): string {
  return `# ${address.replace(/^packages\/[^/]+\//, "")}\n`;
}

function statement(address: string, entries: ReadonlyArray<readonly [string, string, string]>): string {
  const sections: string[] = entries.map(
    ([contract, anchor, reason]: readonly [string, string, string]): string =>
      `## @evidence .agents/skills/contracts/${contract}.md#${anchor}\n\n${reason}\n`,
  );
  return `${heading(address)}\n${sections.join("\n")}`;
}

function codes(analysis: IEvidenceCheckAnalysis): string[] {
  return analysis.report.diagnostics.map((diagnostic: { code: string }): string => diagnostic.code);
}

function enrolled(analysis: IEvidenceCheckAnalysis, claimIndex: number): string[] {
  const claim: IEvidenceGraphClaim = analysis.graphInput.claims[claimIndex]!;
  return claim.unitIds
    .map((unitId: string): string => {
      const address: IEvidenceInventory["addresses"][number] = claim.inventory.addresses.find(
        (candidate: IEvidenceInventory["addresses"][number]): boolean => candidate.unitId === unitId && !candidate.file.endsWith("index.ts"),
      )!;
      return address.segments.join(".");
    })
    .sort();
}
