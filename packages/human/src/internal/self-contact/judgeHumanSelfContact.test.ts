import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { HUMANOID_SKIN_GIVE } from "../humanoid-surfaces/HUMANOID_SKIN_GIVE";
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
  const give: number = HUMANOID_SKIN_GIVE;

  it("admits a press within the skin's give and no deeper", (): void => {
    const verdicts = judgeHumanSelfContact(
      [pair("a", "b", 3, give), pair("c", "d", 3, give * 1.01)],
      [
        { regions: ["b", "a"], kind: "press" },
        { regions: ["c", "d"], kind: "press" },
      ],
    );
    assert.deepEqual(
      verdicts.map((verdict) => verdict.verdict),
      ["declared", "defect"],
    );
  });

  it("does not admit a press whose depth could not be read", (): void => {
    const verdicts = judgeHumanSelfContact(
      [pair("a", "b", 2, null), pair("c", "d", 2, null)],
      [{ regions: ["a", "b"], kind: "press" }, { regions: ["c", "d"], kind: "touch" }],
    );
    assert.deepEqual(verdicts.map((verdict) => verdict.verdict), ["unmeasured", "defect"]);
  });

  it("admits a touch without crossing and refuses one that crosses", (): void => {
    const verdicts = judgeHumanSelfContact(
      [pair("a", "b", 0, 0), pair("c", "d", 1, 1e-4)],
      [
        { regions: ["a", "b"], kind: "touch" },
        { regions: ["c", "d"], kind: "touch" },
      ],
    );
    assert.deepEqual(
      verdicts.map((verdict) => verdict.verdict),
      ["declared", "defect"],
    );
  });

  it("calls an undeclared crossing a defect and an undeclared touch contact", (): void => {
    const verdicts = judgeHumanSelfContact(
      [pair("a", "a", 1, 1e-4), pair("a", "b", 0, 0)],
      [],
    );
    assert.deepEqual(
      verdicts.map((verdict) => [verdict.verdict, verdict.declared]),
      [
        ["defect", null],
        ["contact", null],
      ],
    );
  });

  it("lists declared pairs that never met as apart, the press kept over a touch", (): void => {
    const verdicts = judgeHumanSelfContact(
      [],
      [
        { regions: ["a", "b"], kind: "touch" },
        { regions: ["b", "a"], kind: "press" },
        { regions: ["c", "c"], kind: "touch" },
      ],
    );
    assert.deepEqual(
      verdicts.map((verdict) => [verdict.regions, verdict.declared, verdict.verdict, verdict.pair]),
      [
        [["b", "a"], "press", "apart", null],
        [["c", "c"], "touch", "apart", null],
      ],
    );
  });
});
