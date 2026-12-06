import type { IAutoMovieHalfSpacePlane } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingCellVolume } from "./drawingCellVolume";

const plane = (x: number, y: number, z: number, offset: number): IAutoMovieHalfSpacePlane => ({ normal: { x, y, z }, offset });
// 0 <= x <= 2, 0 <= y <= 3, 0 <= z <= 4.
const BOX: IAutoMovieHalfSpacePlane[] = [
  plane(1, 0, 0, 2),
  plane(-1, 0, 0, 0),
  plane(0, 1, 0, 3),
  plane(0, -1, 0, 0),
  plane(0, 0, 1, 4),
  plane(0, 0, -1, 0),
];

void test("measures a bounded convex cell", (): void => {
  assert.ok(Math.abs(drawingCellVolume(BOX)! - 24) < 1e-9);
});

void test("measures a tetrahedron cut by an oblique plane", (): void => {
  // x, y, z >= 0 and x + y + z <= 1: one sixth.
  const tetrahedron: IAutoMovieHalfSpacePlane[] = [plane(-1, 0, 0, 0), plane(0, -1, 0, 0), plane(0, 0, -1, 0), plane(1, 1, 1, 1)];
  assert.ok(Math.abs(drawingCellVolume(tetrahedron)! - 1 / 6) < 1e-9);
});

void test("counts a repeated or rescaled half-space once and ignores a redundant one", (): void => {
  const repeated: IAutoMovieHalfSpacePlane[] = [...BOX, plane(2, 0, 0, 4), plane(1, 0, 0, 10)];
  assert.ok(Math.abs(drawingCellVolume(repeated)! - 24) < 1e-9);
});

void test("returns null for an open cell", (): void => {
  assert.equal(drawingCellVolume(BOX.slice(0, 5)), null);
  assert.equal(drawingCellVolume(BOX.slice(0, 3)), null);
});
