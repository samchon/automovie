import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryGarment } from "../../index";

describe("AutoMovieGeometryGarment.rimWeights", (): void => {
  test("a rim with no perimeter shares its weight equally", () => {
    for (const count of [1, 3, 8, 16]) {
      const points = Array.from({ length: count }, () => ({ x: -1, y: 2, z: 3 }));
      assert.deepEqual(AutoMovieGeometryGarment.rimWeights(points), points.map(() => 1 / count));
    }
  });

  test("computes chord-length barycentric weights summing to 1 around a closed rim", (): void => {
    // 2 m x 1 m rectangle: perimeter = 6 m, each corner touches one 2 m and one 1 m side -> (2 + 1) / 12 = 0.25.
    const rectWeights = AutoMovieGeometryGarment.rimWeights([
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 2, y: 1, z: 0 },
      { x: 0, y: 1, z: 0 },
    ]);
    assert.equal(rectWeights.length, 4);
    for (const w of rectWeights) assert.ok(Math.abs(w - 0.25) < 1e-12);

    // 3-4-5 right triangle: chords are 3, 5, 4 (perimeter 12) -> weights 7/24, 8/24, 9/24.
    const triWeights = AutoMovieGeometryGarment.rimWeights([
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 0, z: 0 },
      { x: 0, y: 4, z: 0 },
    ]);
    assert.ok(Math.abs(triWeights[0]! - 7 / 24) < 1e-12);
    assert.ok(Math.abs(triWeights[1]! - 8 / 24) < 1e-12);
    assert.ok(Math.abs(triWeights[2]! - 9 / 24) < 1e-12);
    const sum: number = triWeights.reduce((acc: number, w: number): number => acc + w, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12);

    assert.deepEqual(AutoMovieGeometryGarment.rimWeights([]), []);
  });
});
