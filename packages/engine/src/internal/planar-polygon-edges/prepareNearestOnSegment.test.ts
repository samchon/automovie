import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareNearestOnSegment } from "./prepareNearestOnSegment";

describe("prepareNearestOnSegment", () => {
  const nearest = prepareNearestOnSegment({ x: 0, y: 0 }, { x: 2, y: 0 });

  test("projects a point beside the segment onto its interior", () => {
    assert.deepEqual(nearest({ x: 1, y: 1 }), { nearest: { x: 1, y: 0 }, distance: 1 });
  });

  test("clamps beyond either end to that end", () => {
    assert.deepEqual(nearest({ x: -1, y: 0 }), { nearest: { x: 0, y: 0 }, distance: 1 });
    // A 3-4-5 triangle from the far end.
    assert.deepEqual(nearest({ x: 5, y: 4 }), { nearest: { x: 2, y: 0 }, distance: 5 });
  });

  test("answers the start of a degenerate segment", () => {
    const point = prepareNearestOnSegment({ x: 1, y: 1 }, { x: 1, y: 1 });
    assert.deepEqual(point({ x: 4, y: 5 }), { nearest: { x: 1, y: 1 }, distance: 5 });
  });
});
