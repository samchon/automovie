import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

import { selectFormationLod } from "./selectFormationLod";

type Level = Pick<IAutoMovieCompiledFormationLod, "tier" | "minimumPixels" | "deadband">;

describe("selectFormationLod", () => {
  // Any number of levels, with names of the author's own.
  const lod: Level[] = [
    { tier: "face", minimumPixels: 400, deadband: 0 },
    { tier: "body", minimumPixels: 100, deadband: 0.1 },
    { tier: "card", minimumPixels: 10, deadband: 0.2 },
    { tier: "dot", minimumPixels: 0, deadband: 0 },
  ];
  const pick = (projectedPixels: number, previous: string | null = null): string =>
    selectFormationLod({ lod, projectedPixels, previous }).lod.tier;

  test("picks the first level whose size the member reaches", () => {
    assert.deepEqual([500, 400, 399, 100, 99, 10, 9, 0].map((pixels) => pick(pixels)),
      ["face", "face", "body", "body", "card", "card", "dot", "dot"]);
  });

  test("keeps the previous level inside the deadband of the boundary between the two", () => {
    // The body begins at 100 pixels with a tenth on either side.
    assert.deepEqual([pick(91, "body"), pick(89, "body")], ["body", "card"]);
    assert.deepEqual([pick(109, "card"), pick(111, "card")], ["card", "body"]);
    // The face has no deadband.
    assert.deepEqual([pick(399, "face"), pick(400, "body")], ["body", "face"]);
  });

  test("ignores a previous level that the list does not hold and refuses an empty list", () => {
    assert.equal(pick(95, "gone"), "card");
    assert.throws(() => selectFormationLod({ lod: [], projectedPixels: 24, previous: null }), /at least one level/u);
  });
});
