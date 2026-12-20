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
});
