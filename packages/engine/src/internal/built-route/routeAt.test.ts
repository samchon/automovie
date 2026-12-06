import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { routeAt } from "./routeAt";

const ROUTE: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 2, y: 0, z: 0 },
  { x: 2, y: 0, z: 2 },
];
const LENGTHS: number[] = [0, 2, 4];

void test("returns the authored ends at and beyond either fraction bound", (): void => {
  assert.equal(routeAt(ROUTE, LENGTHS, 0), ROUTE[0]);
  assert.equal(routeAt(ROUTE, LENGTHS, -1), ROUTE[0]);
  assert.equal(routeAt(ROUTE, LENGTHS, 1), ROUTE[2]);
  assert.equal(routeAt(ROUTE, LENGTHS, 2), ROUTE[2]);
});

void test("interpolates within the leg holding the arc-length fraction", (): void => {
  assert.deepEqual(routeAt(ROUTE, LENGTHS, 0.25), { x: 1, y: 0, z: 0 });
  assert.deepEqual(routeAt(ROUTE, LENGTHS, 0.75), { x: 2, y: 0, z: 1 });
});

void test("passes over a zero-length leg", (): void => {
  assert.deepEqual(
    routeAt(
      [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      ],
      [0, 0, 1],
      0.5,
    ),
    { x: 0.5, y: 0, z: 0 },
  );
});
