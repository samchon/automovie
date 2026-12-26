import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { invertMatrix4 } from "./invertMatrix4";

function assertIdentity(actual: readonly number[], tolerance: number): void {
  const expected: number[] = AutoMovieGeometryMatrix4.identity();
  for (let i: number = 0; i < 16; ++i)
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `entry ${i}: got ${actual[i]}, expected ${expected[i]}`,
    );
}

describe("invertMatrix4", (): void => {
  test("inverts a non-orthogonal TRS matrix with translation and shear", (): void => {
    const parent: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 1.5, y: -2.25, z: 3.75 },
      { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      { x: 2, y: 0.5, z: 3 },
    );
    const child: number[] = AutoMovieGeometryMatrix4.compose(
      { x: -0.5, y: 4, z: 1.25 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 1.25, y: 2.5, z: 0.75 },
    );
    // Composing a rotated child under non-uniform parent scale produces shear and translation.
    const matrix: number[] = AutoMovieGeometryMatrix4.multiply(parent, child);
    const inverse: number[] | null = invertMatrix4(matrix);
    assert.ok(inverse !== null);
    // Bottom projective row remains [0, 0, 0, 1] and translation stays in column 3.
    assert.ok(Math.abs(inverse[3]!) < 1e-12);
    assert.ok(Math.abs(inverse[7]!) < 1e-12);
    assert.ok(Math.abs(inverse[11]!) < 1e-12);
    assert.ok(Math.abs(inverse[15]! - 1) < 1e-12);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(matrix, inverse), 1e-12);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(inverse, matrix), 1e-12);
  });

  test("inverts a reflected affine transform with negative determinant", (): void => {
    const mirrored: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 2, y: -3, z: 5 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: -2, y: 3, z: 4 },
    );
    const inverse: number[] | null = invertMatrix4(mirrored);
    assert.ok(inverse !== null);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(mirrored, inverse), 1e-12);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(inverse, mirrored), 1e-12);
  });

  test("returns null for a singular or subnormal-determinant matrix", (): void => {
    const singular: number[] = [
      1, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 1, 0,
      1, 2, 3, 1,
    ];
    assert.equal(invertMatrix4(singular), null);
    const subnormal: number[] = [
      1e-110, 0, 0, 0,
      0, 1e-110, 0, 0,
      0, 0, 1e-110, 0,
      0, 0, 0, 1,
    ];
    assert.equal(invertMatrix4(subnormal), null);
  });
});
