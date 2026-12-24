import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { tupleSegmentsMeet } from "./tupleSegmentsMeet";

describe("tupleSegmentsMeet", (): void => {
  test("detects a proper crossing", (): void => {
    assert.equal(tupleSegmentsMeet([0, 0], [2, 2], [0, 2], [2, 0]), true);
  });

  test("counts touching and collinear overlap, not disjoint or parallel segments", (): void => {
    assert.equal(tupleSegmentsMeet([0, 0], [2, 0], [1, 0], [1, 5]), true);
    assert.equal(tupleSegmentsMeet([0, 0], [2, 0], [1, 0], [3, 0]), true);
    assert.equal(tupleSegmentsMeet([0, 0], [1, 0], [2, 0], [3, 0]), false);
    assert.equal(tupleSegmentsMeet([0, 0], [2, 0], [0, 1], [2, 1]), false);
    assert.equal(tupleSegmentsMeet([0, 0], [1, 1], [2, 0], [3, -5]), false);
  });

  test("tells an end that stands one place of binary64 beside the line from one on it", (): void => {
    // Seen from (24, 24) both ends are as far away once the difference is rounded.
    const beside: number = 0.5 + 2 ** -53;
    assert.equal(24 - beside, 24 - 0.5);
    assert.equal(tupleSegmentsMeet([0.5, beside], [0, 5], [24, 24], [0.25, 0.25]), false);
    assert.equal(tupleSegmentsMeet([0.5, 0.5], [0, 5], [24, 24], [0.25, 0.25]), true);
  });
});
