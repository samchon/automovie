
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { polygonShortestEdge } from "./polygonShortestEdge";

void test("measures every edge including the closing one", (): void => {
  // A 3-4-5 triangle: the closing edge from (0, 4) back to the origin is 4.
  assert.equal(polygonShortestEdge([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 }]), 3);
  assert.equal(polygonShortestEdge([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 0, y: 2 }]), 2);
});

void test("returns infinity for no vertices", (): void => {
  assert.equal(polygonShortestEdge([]), Infinity);
});
