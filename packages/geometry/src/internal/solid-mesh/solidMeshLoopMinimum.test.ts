import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshLoopMinimum } from "./solidMeshLoopMinimum";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const square: { chart: [number, number][] } = { chart: [[0, 0], [1, 0], [1, 1], [0, 1]] };
/* A chart stretched twice along u: E = 4, F = 0, G = 1. */
const jet: IAutoMovieSolidSurface.IJet = { p: [0, 0, 0], u: [2, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };

describe("solidMeshLoopMinimum", () => {
  test("accepts a point whose least metric distance to the loop reaches the margin", () => {
    // From (0.5, 0.25): the bottom edge is exactly 0.25 away in the world, the side edges 1.
    assert.equal(solidMeshLoopMinimum(square, 0.5, 0.25, jet, 0.25, undefined), true);
    assert.equal(solidMeshLoopMinimum(square, 0.5, 0.25, jet, 0.26, undefined), false);
    // From (0.1, 0.5): the left edge is 0.2 away in the world although 0.1 in the chart.
    assert.equal(solidMeshLoopMinimum(square, 0.1, 0.5, jet, 0.2 - 1e-12, undefined), true);
    assert.equal(solidMeshLoopMinimum(square, 0.1, 0.5, jet, 0.2 + 1e-12, undefined), false);
  });

  test("measures across the period to the nearest image of the loop", () => {
    // v = 0.9 + 2 pi is the point 0.1 below the top edge.
    assert.equal(solidMeshLoopMinimum(square, 0.5, 0.9 + 2 * Math.PI, jet, 0.1 - 1e-12, 2 * Math.PI), true);
    assert.equal(solidMeshLoopMinimum(square, 0.5, 0.9 + 2 * Math.PI, jet, 0.1 + 1e-12, 2 * Math.PI), false);
  });
});
