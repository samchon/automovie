import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { squareMotionKeyFraction } from "./squareMotionKeyFraction";

describe("squareMotionKeyFraction", () => {
  test("squares exactly, including a negative fraction", () => {
    assert.deepEqual(squareMotionKeyFraction(makeMotionKeyFraction(-2n, 3n)), makeMotionKeyFraction(4n, 9n));
  });
});
