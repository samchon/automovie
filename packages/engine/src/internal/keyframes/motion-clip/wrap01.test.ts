import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { wrap01 } from "./wrap01";

describe("wrap01", () => {
  test("wraps any phase into [0, 1)", () => {
    for (const [x, expected] of [
      [0, 0],
      [0.25, 0.25],
      [1, 0],
      [1.25, 0.25],
      [-0.25, 0.75],
      [-2, 0],
    ] as const)
      assert.equal(wrap01(x), expected, `at ${x}`);
  });
});
