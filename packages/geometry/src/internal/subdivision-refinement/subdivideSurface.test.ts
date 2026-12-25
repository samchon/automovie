import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("reaches the deepest level and refines a strip at any crease sharpness", () => {
    assert.equal(subdivideSurface({ cage: { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]] }, levels: 6 }).faces.length, 4 ** 7);
    // Two unit quads sharing edge 1-4: 2 faces x 4^2 quads x 4 corners.
    const strip = { positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0], faces: [[0, 1, 4, 3], [1, 2, 5, 4]] };
    for (const sharpness of [0, 2.5, 10])
      assert.equal(subdivideSurface({ cage: { ...strip, creases: [{ from: 1, to: 4, sharpness }] }, levels: 2 }).faces.length, 128);
  });

  test("draws a back-to-back square, whose corners have no side", () => {
    const cage = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3], [3, 2, 1, 0]] };
    const surface = subdivideSurface({ cage, levels: 1 });
    assert.equal(surface.faces.length, 32);
    assert.ok(surface.limitPositions.every((x: number): boolean => x >= 0 && x <= 1));
    // Vertex 0 lies between both faces, which cancel.
    const { normalFaces, normals, faces } = surface;
    const at: number = 3 * normalFaces[faces.indexOf(0)]!;
    assert.deepEqual(normals.slice(at, at + 3), [0, 0, 0]);
  });

  test("refuses fewer than one level and arithmetic that overflows", () => {
    const cage = { positions: CUBE_POSITIONS, faces: CUBE_FACES };
    assert.throws(() => subdivideSurface({ cage, levels: 0 }), /at least 1/);
    assert.throws(() => subdivideSurface({ cage: { ...cage, positions: CUBE_POSITIONS.map((x: number): number => 1e308 * x) }, levels: 1 }), /must remain finite/);
  });
});
