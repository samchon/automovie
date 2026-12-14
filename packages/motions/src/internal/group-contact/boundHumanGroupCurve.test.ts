import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { boundHumanGroupCurve } from "./boundHumanGroupCurve";

describe("boundHumanGroupCurve", () => {
  test("cancels shared higher powers before bounding relative motion", () => {
    const left = { origin: 0, axes: [[0, 6, 2], [0, 0], []] };
    const right = { origin: 0, axes: [[8, 5, 2], [-2, -3], []] };

    // The relative derivative is (1, 3, 0) over the entire cell.
    const bound: number | undefined = boundHumanGroupCurve(left, right, 2, 0.5);
    assert.ok(bound !== undefined && 4.5 <= bound && bound < 4.5 + 1e-12);
  });
});
