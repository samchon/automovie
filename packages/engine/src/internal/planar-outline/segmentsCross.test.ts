import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { segmentsCross } from "./segmentsCross";

const A: IAutoMoviePlanarPoint = { x: 0, y: 0 };
const B: IAutoMoviePlanarPoint = { x: 2, y: 2 };

void test("accepts only a proper crossing at an interior point of both", (): void => {
  assert.equal(segmentsCross(A, B, { x: 0, y: 2 }, { x: 2, y: 0 }), true);
  assert.equal(segmentsCross(A, B, { x: 1, y: 1 }, { x: 2, y: 0 }), false);
  assert.equal(segmentsCross(A, B, { x: 3, y: 0 }, { x: 4, y: 2 }), false);
  assert.equal(segmentsCross(A, B, { x: 1, y: 1 }, { x: 3, y: 3 }), false);
});
