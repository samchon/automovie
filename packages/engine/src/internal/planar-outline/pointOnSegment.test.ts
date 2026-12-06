import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { pointOnSegment } from "./pointOnSegment";

void test("accepts points on the closed segment and refuses its extension", (): void => {
  const from: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  const to: IAutoMoviePlanarPoint = { x: 2, y: 2 };
  assert.equal(pointOnSegment({ x: 1, y: 1 }, from, to), true);
  assert.equal(pointOnSegment(from, from, to), true);
  assert.equal(pointOnSegment(to, from, to), true);
  assert.equal(pointOnSegment({ x: 3, y: 3 }, from, to), false);
  assert.equal(pointOnSegment({ x: 1, y: 1.5 }, from, to), false);
});
