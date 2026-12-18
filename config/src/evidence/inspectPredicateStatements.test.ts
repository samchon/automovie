import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  EvidenceChecker,
  createEvidenceConfigPlan,
  type IEvidenceCheckAnalysis,
  type IEvidenceGraphEdge,
} from "@wrtnlabs/evidence";
import { afterEach, describe, it } from "vitest";

import { PREDICATE_EVIDENCE_CONFIG } from "./PREDICATE_EVIDENCE_CONFIG";
import { inspectPredicateStatements } from "./inspectPredicateStatements";

/** Public functions of the fixture, by declaring address. */
const WAVE: string = "packages/motions/src/templates/gesture/AutoMovieMotionWave.ts#AutoMovieMotionWave.wave";
const BOW: string = "packages/motions/src/templates/gesture/AutoMovieMotionWave.ts#AutoMovieMotionWave.bow";
const CHAIR: string = "packages/archetypes/src/furniture/AutoMovieArchetypeChair.ts#AutoMovieArchetypeChair.create";
const WAVE_FILE: string = "packages/motions/src/templates/gesture/AutoMovieMotionWave.ts";

const SOURCES: Record<string, string> = {
  "packages/motions/src/index.ts": 'export * from "./templates";\n',
  "packages/motions/src/templates/index.ts": 'export * from "./gesture/AutoMovieMotionWave";\n',
  [WAVE_FILE]: [
    'import { declareWave } from "../../internal/gesture/declareWave";',
    "",
    "/** Hand gestures. */",
    "export namespace AutoMovieMotionWave {",
    "  /** Declares a wave of the right hand. */",
    '  export function wave(): object { return declareWave("right"); }',
    "  /** Declares a bow from the hips. */",
    '  export function bow(): object { return { kind: "bow" }; }',
    "}",
    "",
  ].join("\n"),
  "packages/motions/src/internal/gesture/declareWave.ts":
    'export function declareWave(side: string): object { return { kind: "wave", side }; }\n',
  "packages/motions/src/templates/gesture/AutoMovieMotionWave.test.ts": "export function test_wave(): void {}\n",
  "packages/motions/src/primitives/compiler/compileMotion.ts": "export function compileMotion(): void {}\n",
  "packages/archetypes/src/index.ts": 'export * from "./furniture/AutoMovieArchetypeChair";\n',
  "packages/archetypes/src/furniture/AutoMovieArchetypeChair.ts": [
    "/** A chair. */",
    "export namespace AutoMovieArchetypeChair {",
    "  /** Declares a chair of the given seat height. */",
    '  export function create(height: number): object { return { kind: "chair", height }; }',
    "}",
    "",
  ].join("\n"),
  "packages/archetypes/src/internal/chair/declareSeat.ts": "export function declareSeat(): void {}\n",
  "packages/archetypes/src/executable/capture.ts": "export function capture(): void {}\n",
  "predicate/README.md": "# Predicates\n\nThe obligation.\n",
};

let root: string | undefined;

afterEach((): void => {
  if (root !== undefined) fs.rmSync(root, { recursive: true, force: true });
  root = undefined;
});

describe("predicate statements", () => {
  it("enrolls exactly the public functions of the cleanup targets", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({ [document(CHAIR)]: heading(CHAIR) });
    assert.deepEqual(enrolled(analysis), [BOW, CHAIR, WAVE].sort());
  });

  it("refuses an empty predicate folder as incomplete", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({});
    assert.equal(analysis.report.exitCode, 2);
    assert.ok(codes(analysis).includes("evidence-files-empty"), codes(analysis).join());
  });

  it("lists every function without a statement as pending", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check({ [document(CHAIR)]: heading(CHAIR) });
    assert.equal(analysis.report.exitCode, 1);
    assert.equal(analysis.graph.claims[0]!.obligations[0]!.missingUnitIds.length, 3);
    assert.ok(codes(analysis).includes("graph-missing-acknowledgement"), codes(analysis).join());
  });

  it("passes one reviewed statement per function", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await reviewed(statements());
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    assert.deepEqual(inspectPredicateStatements(analysis, root!), []);
  });

  it("refuses a statement without a review", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await check(statements());
    assert.equal(analysis.report.exitCode, 1);
    assert.ok(codes(analysis).includes("graph-missing-review"), codes(analysis).join());
  });

  it("expires a statement when its function changes", async (): Promise<void> => {
    await reviewed(statements());
    write({ [WAVE_FILE]: SOURCES[WAVE_FILE]!.replace('declareWave("right")', 'declareWave("left")') });
    const analysis: IEvidenceCheckAnalysis = await analyze();
    assert.equal(analysis.report.exitCode, 1);
    assert.ok(codes(analysis).includes("graph-stale-review"), codes(analysis).join());
  });

  it("keeps a statement current when only a private helper changes", async (): Promise<void> => {
    await reviewed(statements());
    write({
      "packages/motions/src/internal/gesture/declareWave.ts":
        'export function declareWave(side: string): object { return { kind: "wave", side, height: 1 }; }\n',
    });
    const analysis: IEvidenceCheckAnalysis = await analyze();
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
  });

  it("refuses a second statement of one function", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await reviewed({
      ...statements(),
      "predicate/archetypes/furniture/AutoMovieArchetypeChair/copy.md": statement(
        CHAIR,
        CHAIR,
        "A second account of the chair.",
        "predicate/archetypes/furniture/AutoMovieArchetypeChair/copy.md",
      ),
    });
    assert.equal(analysis.report.exitCode, 1, codes(analysis).join());
  });

  it("refuses an exclusion in place of a statement", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await reviewed({
      ...statements(),
      [document(BOW)]: `${heading(BOW)}\n## @evidenceExclude ${target(document(BOW), BOW)}\n\nNot applicable.\n`,
    });
    assert.equal(analysis.report.exitCode, 1, codes(analysis).join());
  });

  it("refuses a statement of a function that is no cleanup target", async (): Promise<void> => {
    const seat: string = "packages/archetypes/src/internal/chair/declareSeat.ts#declareSeat";
    const analysis: IEvidenceCheckAnalysis = await check({
      ...statements(),
      "predicate/archetypes/internal/declareSeat.md": statement(seat, seat, "A private helper.", "predicate/archetypes/internal/declareSeat.md"),
    });
    assert.equal(analysis.report.exitCode, 2, codes(analysis).join());
  });

  it("finds crossed statements that the checker accepts", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await reviewed({
      ...statements(),
      [document(WAVE)]: statement(WAVE, BOW, "Bow declared through the hip hinge."),
      [document(BOW)]: statement(BOW, WAVE, "Wave declared through its helper."),
    });
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, root!);
    assert.equal(problems.length, 2, problems.join("\n"));
    assert.ok(problems.every((problem: string): boolean => problem.includes(" cites ")), problems.join("\n"));
  });

  it("finds two functions stated in one document", async (): Promise<void> => {
    const { [document(BOW)]: _bow, ...rest } = statements();
    const analysis: IEvidenceCheckAnalysis = await reviewed({
      ...rest,
      [document(WAVE)]: `${statement(WAVE, WAVE, "Wave declared through its helper.")}\n${statement(BOW, BOW, "Bow declared as one pose.", document(WAVE))}`,
    });
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, root!);
    assert.ok(problems.some((problem: string): boolean => problem.includes("states 2 functions")), problems.join("\n"));
  });

  it("finds a statement written in the source instead of its document", async (): Promise<void> => {
    const { [document(BOW)]: _bow, ...rest } = statements();
    const fingerprint: string | undefined = fingerprints(await check(statements())).get(BOW);
    assert.ok(fingerprint !== undefined);
    fs.rmSync(path.join(root!, document(BOW)));
    const cited: string = "./AutoMovieMotionWave.ts#AutoMovieMotionWave.bow";
    write({
      [WAVE_FILE]: SOURCES[WAVE_FILE]!.replace(
        "  /** Declares a bow from the hips. */",
        [
          "  /**",
          "   * Declares a bow from the hips.",
          "   *",
          `   * @evidence ${cited} Returns one bow declaration.`,
          `   * @evidenceReview ${cited} #${fingerprint} Opened the function.`,
          "   */",
        ].join("\n"),
      ),
    });
    const analysis: IEvidenceCheckAnalysis = await reviewed(rest);
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, root!);
    assert.ok(problems.some((problem: string): boolean => problem.includes("in the source")), problems.join("\n"));
  });

  it("finds one text repeated for two functions", async (): Promise<void> => {
    const analysis: IEvidenceCheckAnalysis = await reviewed({
      ...statements(),
      [document(BOW)]: statement(BOW, BOW, "Only declares; the compiler computes."),
      [document(WAVE)]: statement(WAVE, WAVE, "Only declares; the compiler computes."),
    });
    assert.equal(analysis.report.exitCode, 0, codes(analysis).join());
    const problems: string[] = inspectPredicateStatements(analysis, root!);
    assert.ok(problems.some((problem: string): boolean => problem.includes("repeats")), problems.join("\n"));
  });
});

/** Writes a fixture tree with the given statement documents and checks it. */
async function check(documents: Record<string, string>): Promise<IEvidenceCheckAnalysis> {
  if (root === undefined) {
    root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-predicate-")));
    write(SOURCES);
  }
  write(documents);
  return analyze();
}

/** Checks the documents, then adds each statement's review at its current fingerprint and checks again. */
async function reviewed(documents: Record<string, string>): Promise<IEvidenceCheckAnalysis> {
  const first: IEvidenceCheckAnalysis = await check(documents);
  const updated: Record<string, string> = {};
  for (const [file, text] of Object.entries(documents))
    updated[file] = text.replace(/^## @evidence (\S+)\n/gm, (line: string, cited: string): string => {
      const address: string = path.posix.normalize(path.posix.join(path.posix.dirname(file), cited));
      const fingerprint: string | undefined = fingerprints(first).get(address);
      return fingerprint === undefined
        ? line
        : `${line}\n<!-- @evidenceReview ${cited} #${fingerprint} Opened the function and every helper it calls. -->\n`;
    });
  write(updated);
  return analyze();
}

/** Runs the repository's predicate configuration against the fixture tree. */
function analyze(): Promise<IEvidenceCheckAnalysis> {
  return EvidenceChecker.evaluate(createEvidenceConfigPlan(PREDICATE_EVIDENCE_CONFIG, path.join(root!, "evidence.config.ts")));
}

function write(files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    const location: string = path.join(root!, file);
    fs.mkdirSync(path.dirname(location), { recursive: true });
    fs.writeFileSync(location, text);
  }
}

/** One statement per public function, each with its own text. */
function statements(): Record<string, string> {
  return {
    [document(WAVE)]: statement(WAVE, WAVE, "Returns the wave declaration that `declareWave` builds from the side."),
    [document(BOW)]: statement(BOW, BOW, "Returns one bow declaration and computes nothing."),
    [document(CHAIR)]: statement(CHAIR, CHAIR, "Returns the chair declaration with the seat height it was given."),
  };
}

/** The statement document of a function: `predicate/<package>/<path under src without .ts>/<accessor>.md`. */
function document(address: string): string {
  const [file, accessor] = address.split("#") as [string, string];
  const [, owner, rest] = /^packages\/([^/]+)\/src\/(.+)\.ts$/.exec(file)!;
  return `predicate/${owner}/${rest}/${accessor}.md`;
}

function heading(address: string): string {
  return `# ${address}\n`;
}

function statement(owner: string, cited: string, reason: string, file: string = document(owner)): string {
  return `${heading(owner)}\n## @evidence ${target(file, cited)}\n\n${reason}\n`;
}

/** The cited address, relative to the statement document. */
function target(file: string, cited: string): string {
  const [source, accessor] = cited.split("#") as [string, string];
  return `${path.posix.relative(path.posix.dirname(file), source)}#${accessor}`;
}

function codes(analysis: IEvidenceCheckAnalysis): string[] {
  return analysis.report.diagnostics.map((diagnostic: { code: string }): string => diagnostic.code);
}

/** The scope fingerprint of every function, by each of its relative addresses. */
function fingerprints(analysis: IEvidenceCheckAnalysis): Map<string, string> {
  const units: Map<string, string> = new Map();
  for (const edge of analysis.graph.claims[0]!.obligations[0]!.edges as IEvidenceGraphEdge[])
    units.set(edge.targetUnitId, edge.fingerprint);
  const result: Map<string, string> = new Map();
  for (const address of analysis.graphInput.claims[0]!.inventory.addresses) {
    const fingerprint: string | undefined = units.get(address.unitId);
    if (fingerprint !== undefined) result.set(`${relative(address.file)}#${address.segments.join(".")}`, fingerprint);
  }
  return result;
}

/** Declaring addresses of the functions the claim enrolls, sorted. */
function enrolled(analysis: IEvidenceCheckAnalysis): string[] {
  const claim = analysis.graphInput.claims[0]!;
  return claim.unitIds
    .map((unitId: string): string => {
      const address = claim.inventory.addresses.find(
        (candidate): boolean => candidate.unitId === unitId && !candidate.file.endsWith("index.ts"),
      )!;
      return `${relative(address.file)}#${address.segments.join(".")}`;
    })
    .sort();
}

function relative(file: string): string {
  return path.relative(root!, decodeURIComponent(file.replace(/^file:\/\/\/?/, ""))).replaceAll("\\", "/");
}
