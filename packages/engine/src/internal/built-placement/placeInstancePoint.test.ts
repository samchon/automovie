import type { IAutoMovieInstanceSetDesign } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placeInstancePoint } from "./placeInstancePoint";

const set = (facingDeg: number): IAutoMovieInstanceSetDesign =>
  ({ anchor: { x: 10, y: 1, z: 20 }, facingDeg }) as unknown as IAutoMovieInstanceSetDesign;

void test("offsets a layout point by the anchor under no heading", (): void => {
  assert.deepEqual(placeInstancePoint(set(0), { x: 1, y: 2, z: 3 }), { x: 11, y: 3, z: 23 });
});

void test("turns the plan offset about the vertical by the base heading", (): void => {
  assert.deepEqual(placeInstancePoint(set(90), { x: 1, y: 2, z: 3 }), { x: 13, y: 3, z: 19 });
  assert.deepEqual(placeInstancePoint(set(180), { x: 1, y: 2, z: 3 }), { x: 9, y: 3, z: 17 });
});
