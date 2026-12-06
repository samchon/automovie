import type { IAutoMovieHalfSpacePlane } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { axisAlignedCellBox } from "./axisAlignedCellBox";

const plane = (x: number, y: number, z: number, offset: number): IAutoMovieHalfSpacePlane =>
  ({ normal: { x, y, z }, offset }) as IAutoMovieHalfSpacePlane;
const CUBE: IAutoMovieHalfSpacePlane[] = [
  plane(1, 0, 0, 1),
  plane(-1, 0, 0, 1),
  plane(0, 2, 0, 4),
  plane(0, -1, 0, 1),
  plane(0, 0, 1, 3),
  plane(0, 0, -1, 1),
];

void test("bounds a cell by its axis-aligned half-spaces", (): void => {
  assert.deepEqual(axisAlignedCellBox(CUBE), { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 2, z: 3 } });
});

void test("refuses an oblique plane or an axis left unbounded above", (): void => {
  assert.equal(axisAlignedCellBox([...CUBE, plane(1, 1, 0, 1)]), null);
  assert.equal(axisAlignedCellBox(CUBE.filter((_, index: number): boolean => index !== 4)), null);
});
