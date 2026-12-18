import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { segmentShare } from "./segmentShare";

describe("segmentShare", () => {
  test("reads the projection's fraction along the span", () => {
    // The span (4, 0) from the origin and the point (1, 3).
    assert.equal(segmentShare(4, 16), 0.25);
  });

  test("clamps to the segment's ends", () => {
    assert.equal(segmentShare(-4, 16), 0);
    assert.equal(segmentShare(36, 16), 1);
  });

  test("reads a segment of no length as its start", () => {
    assert.equal(segmentShare(0, 0), 0);
  });
});
