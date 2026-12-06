import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { pointInPolygon } from "./pointInPolygon";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("counts the boundary as inside and the exterior as outside", (): void => {
  assert.equal(pointInPolygon({ x: 1, y: 1 }, SQUARE), true);
  assert.equal(pointInPolygon({ x: 2, y: 1 }, SQUARE), true);
  assert.equal(pointInPolygon({ x: 0, y: 0 }, SQUARE), true);
  assert.equal(pointInPolygon({ x: 3, y: 1 }, SQUARE), false);
});

void test("refuses the notch of a concave polygon", (): void => {
  const u: IAutoMoviePlanarPoint[] = [
    { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 2, y: 3 },
    { x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 0, y: 3 },
  ];
  assert.equal(pointInPolygon({ x: 1.5, y: 2 }, u), false);
  assert.equal(pointInPolygon({ x: 0.5, y: 2 }, u), true);
});
