import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { clipHalfPlane } from "./clipHalfPlane";

const SQUARE = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("keeps the part of the polygon where a x + b y <= c, with the crossings", (): void => {
  assert.deepEqual(clipHalfPlane(SQUARE, 1, 0, 1), [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 2 },
    { x: 0, y: 2 },
  ]);
});

void test("keeps a polygon wholly inside and drops one wholly outside", (): void => {
  assert.deepEqual(clipHalfPlane(SQUARE, 1, 0, 5), SQUARE);
  assert.deepEqual(clipHalfPlane(SQUARE, 1, 0, -1), []);
});

void test("keeps corners on the line without adding a crossing", (): void => {
  assert.deepEqual(clipHalfPlane(SQUARE, 1, 1, 2), [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
  ]);
});
