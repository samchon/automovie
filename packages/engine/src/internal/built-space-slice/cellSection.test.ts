import type { IAutoMovieConvexSpaceCell } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ILine } from "./ILine";
import type { ISection } from "./ISection";
import { cellSection } from "./cellSection";

/** The unit cube 0 <= x, y, z <= 1 as inward half-spaces normal . p <= offset. */
const CUBE: IAutoMovieConvexSpaceCell = {
  id: "cube",
  planes: [
    { normal: { x: 1, y: 0, z: 0 }, offset: 1 },
    { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
    { normal: { x: 0, y: 0, z: -2 }, offset: 0 },
    { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
  ],
};
const plain = (line: ILine): number[] => [line.a, line.b, line.e, line.x0, line.z0, line.dx, line.dz].map((value: number): number => value + 0);

void test("cuts each slanted plane to a plan line and skips a level plane that admits the height", (): void => {
  const section: ISection | null = cellSection(CUBE, 0.5);
  assert.notEqual(section, null);
  assert.deepEqual(section!.lines.map(plain), [
    [1, 0, 1, 1, 0, 0, 1],
    [0, -2, 0, 0, 0, 1, 0],
  ]);
});

void test("reads a level plane that excludes the height as an empty section", (): void => {
  assert.equal(cellSection(CUBE, 1 + 1e-6), null);
  assert.equal(cellSection(CUBE, -1e-6), null);
  assert.notEqual(cellSection(CUBE, 1 + 5e-10), null);
});
