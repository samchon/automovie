import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { polygonInside } from "./polygonInside";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("accepts a polygon inside or sharing the boundary of another", (): void => {
  assert.equal(polygonInside([{ x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 }, { x: 1, y: 1.5 }], SQUARE), true);
  assert.equal(polygonInside(SQUARE, SQUARE), true);
});

void test("refuses an edge that leaves through a notch although every vertex is inside", (): void => {
  const u: IAutoMoviePlanarPoint[] = [
    { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 2, y: 3 },
    { x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 0, y: 3 },
  ];
  const bridge: IAutoMoviePlanarPoint[] = [
    { x: 0.5, y: 2 }, { x: 2.5, y: 2 }, { x: 2.5, y: 2.5 }, { x: 0.5, y: 2.5 },
  ];
  assert.equal(polygonInside(bridge, u), false);
});

void test("refuses a polygon with a vertex outside", (): void => {
  assert.equal(polygonInside([{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 1, y: 1.5 }], SQUARE), false);
});
