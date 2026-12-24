import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGroundQueryPoint } from "@automovie/interface";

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
      // The notch starts at x = 1, and a ring of 4 m holds 4e-12 m for one place.
      [{ x: 1 + 3e-12, z: 2 }, true],
      [{ x: 1 + 6e-12, z: 2 }, false],
    ];
    for (const size of [2 ** -30, 1, 2 ** 30])
      for (const polygon of [footprint, [...footprint].reverse()]) {
        const contains = prepareSurfaceContainsPoint(
          polygon.map(({ x, z }) => ({ x: x * size, z: z * size })),
        );
        for (const [{ x, z }, expected] of cases)
          assert.equal(contains({ x: x * size, z: z * size }), expected, `x=${x}, z=${z}, size=${size}`);
      }
  });

  test("rejects every point in an empty footprint", () => {
    assert.equal(prepareSurfaceContainsPoint([])({ x: 0, z: 0 }), false);
  });
});
