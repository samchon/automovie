import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../test/engine/makeRng";
import { seededPlacement } from "../test/engine/seededPlacement";
import { deriveAreaWeightedNormals32 } from "./deriveAreaWeightedNormals32";

describe("deriveAreaWeightedNormals32", () => {
  test("gives one triangle its side, with and without indices", () => {
    // (vC - vB) x (vA - vB) = (-2, 1, 0) x (-2, 0, 0) = (0, 0, 2).
    const positions = new Float32Array([0, 0, 0, 2, 0, 0, 0, 1, 0]);
    const indexed = deriveAreaWeightedNormals32(positions, new Uint16Array([0, 1, 2]));
    assert.deepEqual(Array.from(indexed), [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    assert.deepEqual(Array.from(deriveAreaWeightedNormals32(positions, null)), Array.from(indexed));
  });

  test("weighs the sides around a ridge by their areas, however it is turned, moved and sized", () => {
    // Two rectangles meet at a right angle along X: one faces +Y and is 1 wide, one faces +Z and is 3 high.
    const corners: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 2, y: 0, z: -1 }, { x: 0, y: -3, z: 0 }, { x: 2, y: -3, z: 0 },
    ];
    // Corner 0 has one triangle of the first and both of the second, corner 1 the other way round.
    const indices: number[] = [0, 1, 2, 1, 3, 2, 0, 4, 1, 4, 5, 1];
    const areas: Record<number, [number, number]> = { 0: [1, 3], 1: [2, 6], 2: [1, 0], 5: [0, 1] };
    for (const seed of [1, 2, 3])
      for (const factor of [1e-3, 1, 1e3]) {
        const { turn, place, reach } = seededPlacement(makeRng(seed), factor);
        const positions = new Float32Array(corners.map(place).flatMap(({ x, y, z }): number[] => [x, y, z]));
        const normals = deriveAreaWeightedNormals32(positions, new Uint16Array(indices));
        // Single precision rounds each coordinate by 2^-24 of its size. A normal turns by that beside the shortest side.
        const rounding: number = 32 * 2 ** -24 * (1 + reach / factor);
        for (const [corner, [up, front]] of Object.entries(areas)) {
          const size: number = Math.hypot(up, front);
          const expected: IAutoMovieVector3 = turn({ x: 0, y: up / size, z: front / size });
          for (const [k, axis] of (["x", "y", "z"] as const).entries())
            assert.ok(Math.abs(normals[3 * Number(corner) + k]! - expected[axis]) <= rounding, `corner ${corner}, seed ${seed}, size ${factor}`);
        }
      }
  });
});
