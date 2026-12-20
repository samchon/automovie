import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { pointInTupleRing } from "./pointInTupleRing";

describe("pointInTupleRing", () => {
  const square: [number, number][] = [[1, 1], [2, 1], [2, 2], [1, 2]];

  test("reads odd parity inside the ring and even parity on each outer side", () => {
    for (const ring of [square, [...square].reverse()]) {
      assert.equal(pointInTupleRing(ring, 1.5, 1.5), true);
      assert.equal(pointInTupleRing(ring, 0.5, 1.5), false);
      assert.equal(pointInTupleRing(ring, 2.5, 1.5), false);
      assert.equal(pointInTupleRing(ring, 1.5, 2.5), false);
    }
    assert.equal(pointInTupleRing([], 0, 0), false);
  });

  test("counts a corner on the ray once", () => {
    // The ray from (0.5, 1) passes the diamond's right corner (2, 1).
    const diamond: [number, number][] = [[1, 0], [2, 1], [1, 2], [0, 1]];
    assert.equal(pointInTupleRing(diamond, 0.5, 1), true);
    assert.equal(pointInTupleRing(diamond, -1, 1), false);
  });
});
