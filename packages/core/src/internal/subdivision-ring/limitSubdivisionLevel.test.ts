import { AutoMovieGeometrySubdivisionRefinementOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { limitSubdivisionLevel } from "./limitSubdivisionLevel";

const admitSubdivisionCage = AutoMovieGeometrySubdivisionRefinementOperations.admitSubdivisionCage;

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("limitSubdivisionLevel", () => {
  test("reads the cube corners' limit (n^2 v + 4 sum e + sum f) / (n (n + 5)) = 1/2 after one refinement", () => {
    const limit = limitSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES }));
    near(limit.positions, CUBE_POSITIONS.map((x: number): number => x / 2));
    near(limit.normals, CUBE_POSITIONS.map((x: number): number => x / Math.sqrt(3)));
    assert.deepEqual(limit.cornerNormals, CUBE_FACES.flat());
  });

  test("splits normals along an infinitely sharp crease loop", () => {
    // Crease the four edges around z = -1: each bottom corner gets one normal per side.
    const creases = [[0, 2], [2, 3], [3, 1], [1, 0]].map(([from, to]) => ({ from: from!, to: to!, sharpness: 10 }));
    const limit = limitSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES, creases }));
    assert.equal(limit.normals.length, 3 * (4 * 2 + 4));
    // The bottom face, bounded by the crease loop, stays the plane z = -1 facing down.
    const bottom: number = limit.cornerNormals[0]!;
    near(limit.normals.slice(3 * bottom, 3 * bottom + 3), [0, 0, -1], 1e-12);
  });
});
