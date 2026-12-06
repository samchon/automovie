import type { IAutoMovieGroundQueryPoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSurfaceContainsPoint } from "./prepareSurfaceContainsPoint";

describe("prepareSurfaceContainsPoint", () => {
  test("includes concave boundaries and rejects the notch in either winding", () => {
    const footprint: readonly IAutoMovieGroundQueryPoint[] = [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
      { x: 4, z: 1 },
      { x: 1, z: 1 },
      { x: 1, z: 4 },
      { x: 0, z: 4 },
    ];
    const cases: readonly (readonly [
      IAutoMovieGroundQueryPoint,
      boolean,
    ])[] = [
      [{ x: 0.5, z: 2.5 }, true],
      [{ x: 2.5, z: 0.5 }, true],
      [{ x: 2.5, z: 2.5 }, false],
      [{ x: 1, z: 1 }, true],
      [{ x: 0, z: 2 }, true],
      // The notch starts at x = 1 and the edge tolerance is 1e-9 m.
      [{ x: 1 + 0.5e-9, z: 2 }, true],
      [{ x: 1 + 2e-9, z: 2 }, false],
    ];
    for (const polygon of [footprint, [...footprint].reverse()]) {
      const contains = prepareSurfaceContainsPoint(polygon);
      for (const [point, expected] of cases)
        assert.equal(contains(point), expected, `x=${point.x}, z=${point.z}`);
    }
  });

  test("rejects every point in an empty footprint", () => {
    assert.equal(prepareSurfaceContainsPoint([])({ x: 0, z: 0 }), false);
  });
});
