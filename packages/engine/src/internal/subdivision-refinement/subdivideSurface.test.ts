import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subdivideSurface } from "./subdivideSurface";

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("subdivideSurface", () => {
  test("keeps the cube's corner limits through refinement while the control corners shrink to 5/9", () => {
    const surface = subdivideSurface({ cage: { positions: CUBE_POSITIONS, faces: CUBE_FACES }, levels: 1 });
    assert.deepEqual([surface.positions.length, surface.faces.length], [3 * 26, 4 * 24]);
    near(surface.positions.slice(0, 3), [-5 / 9, -5 / 9, -5 / 9]);
    near(surface.limitPositions.slice(0, 3), [-0.5, -0.5, -0.5]);
  });

  test("refuses levels outside 1 to 6 and arithmetic that overflows", () => {
    const cage = { positions: CUBE_POSITIONS, faces: CUBE_FACES };
    assert.throws(() => subdivideSurface({ cage, levels: 0 }), /from 1 to 6/);
    assert.throws(() => subdivideSurface({ cage, levels: 7 }), /from 1 to 6/);
    assert.throws(() => subdivideSurface({ cage: { ...cage, positions: CUBE_POSITIONS.map((x: number): number => 1e308 * x) }, levels: 1 }), /must remain finite/);
  });
});
