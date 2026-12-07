import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { subdivisionRingEigenbasisDot } from "./subdivisionRingEigenbasisDot";

describe("subdivisionRingEigenbasisDot", () => {
  test("sums the products over every weight of the ring", () => {
    assert.equal(subdivisionRingEigenbasisDot([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]), 35);
    assert.equal(subdivisionRingEigenbasisDot([], []), 0);
  });
});
