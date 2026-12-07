import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanSegmentFrameMid } from "./humanSegmentFrameMid";

describe("humanSegmentFrameMid", () => {
  test("halves the sum of the two points", () => {
    assert.deepEqual(humanSegmentFrameMid([3, -4, 12], [-2, 5, 1]), [0.5, 0.5, 6.5]);
  });
});
