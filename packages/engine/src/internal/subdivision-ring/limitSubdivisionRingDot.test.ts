import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { limitSubdivisionRingDot } from "./limitSubdivisionRingDot";

describe("limitSubdivisionRingDot", () => {
  test("is the three-component dot product", () => {
    assert.equal(limitSubdivisionRingDot([1, 2, 3], [4, -5, 6]), 12);
    // Products -0, -0 and -0 sum in order to -0.
    assert.ok(Object.is(limitSubdivisionRingDot([-0, 0, 0], [1, -1, -1]), -0));
  });
});
