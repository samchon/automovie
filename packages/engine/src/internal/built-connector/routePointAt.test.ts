import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { routePointAt } from "./routePointAt";

const ROUTE: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 2, y: 0, z: 0 },
  { x: 2, y: 0, z: 2 },
];
const CUMULATIVE: number[] = [0, 2, 4];

void test("interpolates within the leg holding an arc length", (): void => {
  assert.deepEqual(routePointAt(ROUTE, CUMULATIVE, 1), { x: 1, y: 0, z: 0 });
  assert.deepEqual(routePointAt(ROUTE, CUMULATIVE, 3), { x: 2, y: 0, z: 1 });
});

void test("extends the end legs beyond the route", (): void => {
  assert.deepEqual(routePointAt(ROUTE, CUMULATIVE, 5), { x: 2, y: 0, z: 3 });
  assert.deepEqual(routePointAt(ROUTE, CUMULATIVE, -1), { x: -1, y: 0, z: 0 });
});
