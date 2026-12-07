import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { positiveQuadrupedRest } from "./positiveQuadrupedRest";

describe("positiveQuadrupedRest", (): void => {
  test("returns a positive clock unchanged", (): void => {
    for (const value of [Number.MIN_VALUE, 0.5, 3, Infinity])
      assert.equal(positiveQuadrupedRest(value, "loweringSeconds"), value);
  });

  test("refuses zero and negative clocks", (): void => {
    for (const value of [0, -0, -1, -Infinity])
      assert.throws(
        (): unknown => positiveQuadrupedRest(value, "risingSeconds"),
        /risingSeconds must be positive/,
      );
  });
});
