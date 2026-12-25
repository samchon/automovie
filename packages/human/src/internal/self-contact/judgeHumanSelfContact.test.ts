import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanSelfContactDeclaration } from "./IHumanSelfContactDeclaration";
import type { IHumanSelfContactVerdict } from "./IHumanSelfContactVerdict";
import type { IHumanTissue } from "./IHumanTissue";
import { judgeHumanSelfContact } from "./judgeHumanSelfContact";

describe("judgeHumanSelfContact", (): void => {
  const pair = (
    a: string,
    b: string,
    crossings: number,
    depth: number | null,
  ): AutoMovieGeometryMeshInspectionOperations.IRegionContactPair => ({
    regions: [a, b],
    crossings,
    crossingArea: crossings * 1e-6,
    depth,
    pockets: a === b ? null : [depth ? { vertex: 0, depth } : null, null],
    contactArea: 1e-5,
    triangles: [],
  });
  const matter: Readonly<Record<string, IHumanTissue | null>> = {
    hand: { thickness: 0.003, share: 0.5 },
    belly: { thickness: 0.04, share: 0.5 },
    shin: { thickness: 0.004, share: 0.5 },
    box: { thickness: 0, share: 0 },
    stone: { thickness: 0, share: 0 },
    tongue: null,
  };
  const judge = (
    pairs: readonly AutoMovieGeometryMeshInspectionOperations.IRegionContactPair[],
    declarations: readonly IHumanSelfContactDeclaration[],
  ): IHumanSelfContactVerdict[] =>
    judgeHumanSelfContact(pairs, declarations, ({ regions }) => [
      { vertex: 0, tissue: matter[regions[0]]! },
      { vertex: 1, tissue: matter[regions[1]]! },
    ]);
  const press = (a: string, b: string): IHumanSelfContactDeclaration => ({ regions: [a, b], kind: "press" });
  const touch = (a: string, b: string): IHumanSelfContactDeclaration => ({ regions: [a, b], kind: "touch" });
  const words = (verdicts: readonly IHumanSelfContactVerdict[]): string[] =>
    verdicts.map(({ verdict }) => verdict);

  it("admits a hand 15 mm in a belly and not in a shin, and nothing between two boxes", (): void => {
    const verdicts = judge(
      [pair("hand", "belly", 3, 0.015), pair("hand", "shin", 3, 0.015), pair("box", "stone", 3, 0.001)],
      [press("belly", "hand"), press("hand", "shin"), press("box", "stone")],
    );
    assert.deepEqual(words(verdicts), ["declared", "defect", "defect"]);
    // Half of 3 and 40 mm, half of 3 and 4 mm, nothing: each with 0.1 mm of reading.
    for (const [i, limit] of [0.0216, 0.0036, 0.0001].entries())
      assert.ok(Math.abs(verdicts[i]!.limit! - limit) < 1e-12);
  });

  it("judges a crossing that nobody declared by the same limit and names it", (): void => {
    const verdicts = judge(
      [pair("hand", "belly", 1, 0.015), pair("hand", "shin", 1, 0.015), pair("hand", "hand", 1, 0.002), pair("box", "belly", 0, 0)],
      [],
    );
    assert.deepEqual(words(verdicts), ["pressed", "defect", "pressed", "contact"]);
    assert.ok(verdicts.every(({ declared }) => declared === null));
  });

  it("does not admit a press without a depth or without a known tissue", (): void => {
    const pairs = [pair("hand", "belly", 2, null), pair("hand", "tongue", 2, 0.001)];
    assert.deepEqual(
      words(judge(pairs, [press("hand", "belly"), press("hand", "tongue")])),
      ["unmeasured", "unmeasured"],
    );
    assert.deepEqual(words(judge(pairs, [])), ["defect", "defect"]);
  });

  it("admits a touch without crossing and none that crosses, however little", (): void => {
    const verdicts = judge(
      [pair("hand", "belly", 0, 0), pair("hand", "shin", 1, 1e-4)],
      [touch("hand", "belly"), touch("hand", "shin")],
    );
    assert.deepEqual(words(verdicts), ["declared", "defect"]);
  });

  it("lists declared pairs that never met as apart, the press kept over a touch", (): void => {
    const verdicts = judge([], [touch("a", "b"), press("b", "a"), touch("c", "c")]);
    assert.deepEqual(
      verdicts.map((verdict) => [verdict.regions, verdict.declared, verdict.verdict, verdict.pair, verdict.limit]),
      [
        [["b", "a"], "press", "apart", null, null],
        [["c", "c"], "touch", "apart", null, null],
      ],
    );
  });
});
