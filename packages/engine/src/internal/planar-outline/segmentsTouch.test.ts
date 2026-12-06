import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { segmentsTouch } from "./segmentsTouch";

const A: IAutoMoviePlanarPoint = { x: 0, y: 0 };
const B: IAutoMoviePlanarPoint = { x: 2, y: 2 };

void test("accepts crossings, end contacts and collinear overlap", (): void => {
  assert.equal(segmentsTouch(A, B, { x: 0, y: 2 }, { x: 2, y: 0 }), true);
  assert.equal(segmentsTouch(A, B, { x: 1, y: 1 }, { x: 2, y: 0 }), true);
  assert.equal(segmentsTouch(A, B, { x: 1, y: 1 }, { x: 3, y: 3 }), true);
});

void test("refuses disjoint and collinear-apart segments", (): void => {
  assert.equal(segmentsTouch(A, B, { x: 3, y: 0 }, { x: 4, y: 2 }), false);
  assert.equal(segmentsTouch(A, B, { x: 3, y: 3 }, { x: 4, y: 4 }), false);
});
