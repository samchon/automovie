import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { evaluateSubdivisionLevel } from "./evaluateSubdivisionLevel";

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

  test("refuses a level with a non-quad face", () => {
    assert.throws(() => evaluateSubdivisionLevel(admitSubdivisionCage({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], faces: [[0, 1, 2]] })), /quad generating level/);
  });
});
