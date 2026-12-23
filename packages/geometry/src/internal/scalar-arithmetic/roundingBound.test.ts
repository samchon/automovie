import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { roundingBound } from "./roundingBound";

describe("roundingBound", () => {
  test("covers what a sum of rounded terms loses, at any size", () => {
    for (const size of [1e-9, 1, 1e9]) {
      let sum: number = 0;
      for (let i: number = 0; i < 1000; ++i) sum += 0.1 * size;
      const error: number = Math.abs(sum - 100 * size);
      assert.ok(error > 0);
      assert.ok(error <= roundingBound(2000, sum, -size));
    }
  });

  test("allows nothing when no magnitude entered", () => {
    assert.equal(roundingBound(8), 0);
    assert.equal(roundingBound(8, 0), 0);
  });
});
