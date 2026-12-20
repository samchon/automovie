import { AutoMovieGeometrySubdivisionRefinementOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionCage } from "@automovie/interface";

import { evaluateSubdivisionLevel } from "./evaluateSubdivisionLevel";

import { subdivideSurface } from "./subdivideSurface";

const admitSubdivisionCage = AutoMovieGeometrySubdivisionRefinementOperations.admitSubdivisionCage;
const refineSubdivisionLevel = AutoMovieGeometrySubdivisionRefinementOperations.refineSubdivisionLevel;

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("evaluateSubdivisionLevel", () => {
  test("pushes each cube corner to its limit (1/2, 1/2, 1/2) with the radial normal", () => {
    const surface = evaluateSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES }));
    near(surface.limitPositions, CUBE_POSITIONS.map((x: number): number => x / 2));
    near(surface.normals, CUBE_POSITIONS.map((x: number): number => x / Math.sqrt(3)));
    assert.deepEqual(surface.normalFaces, CUBE_FACES.flat());
    assert.deepEqual(surface.faces, CUBE_FACES.flat());
  });

  test("names each vertex by the first corner that uses it", () => {
    const surface = evaluateSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES }));
    assert.deepEqual(surface.parameters.slice(0, 4), [
      { face: 0, corner: null, u: 0, v: 0 },
      { face: 0, corner: null, u: 0, v: 1 },
      { face: 0, corner: null, u: 1, v: 0 },
      { face: 0, corner: null, u: 1, v: 1 },
    ]);
  });

  test("reads an all-quad level's storage in place and gives a flat square the +z normal", () => {
    const level = admitSubdivisionCage({ positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]] });
    const surface = evaluateSubdivisionLevel(level);
    assert.equal(surface.faces, level.topology.faceVertices);
    assert.equal(surface.positions, level.positions);
    assert.deepEqual([surface.normalFaces.length, surface.limitPositions.length], [4, 12]);
    near(surface.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 1e-12);
  });

  test("refuses a triangle or pentagon until one refinement splits it into a quad per corner", () => {
    for (const cage of [
      { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], faces: [[0, 1, 2]] },
      { positions: [0, 0, 0, 2, 0, 0, 3, 1, 0, 1, 2, 0, 0, 1, 0], faces: [[0, 1, 2, 3, 4]] },
    ] satisfies IAutoMovieSubdivisionCage[]) {
      const level = admitSubdivisionCage(cage);
      assert.throws(() => evaluateSubdivisionLevel(level), /quad generating level/);
      const refined = evaluateSubdivisionLevel(refineSubdivisionLevel(level));
      assert.deepEqual([refined.faces.length, refined.normalFaces.length], [4 * cage.faces[0]!.length, 4 * cage.faces[0]!.length]);
      assert.deepEqual(subdivideSurface({ cage, levels: 1 }).faces, refined.faces);
    }
  });
});
