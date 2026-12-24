import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidRailPlane } from "./solidRailPlane";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const jet = (u: [number, number, number], v: [number, number, number]): IAutoMovieSolidSurface.IJet => ({
  p: [0, 0, 0],
  u,
  v,
  uu: [0, 0, 0],
  uv: [0, 0, 0],
  vv: [0, 0, 0],
});

describe("solidRailPlane", () => {
  test("returns the unit normal of the plane holding the surface normal and the chart direction", () => {
    // n = z, d = 2x on a stretched chart: the plane through z and x has normal n x d / |n x d| = y.
    assert.deepEqual(solidRailPlane(jet([2, 0, 0], [0, 3, 0]), [1, 0]).map((x: number): number => x + 0), [0, 1, 0]);
    // d = 3y: n x d points along -x.
    assert.deepEqual(solidRailPlane(jet([2, 0, 0], [0, 3, 0]), [0, 1]).map((x: number): number => x + 0), [-1, 0, 0]);
  });

  test("returns the zero vector for a vanishing direction", () => {
    assert.deepEqual(solidRailPlane(jet([1, 0, 0], [0, 1, 0]), [0, 0]), [0, 0, 0]);
  });
});
