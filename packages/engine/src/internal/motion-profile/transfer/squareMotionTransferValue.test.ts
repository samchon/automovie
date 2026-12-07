import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { squareMotionTransferValue } from "./squareMotionTransferValue";

describe("squareMotionTransferValue", () => {
  test("squares a negative and a fractional value", () => {
    assert.equal(squareMotionTransferValue(-3), 9);
    assert.equal(squareMotionTransferValue(0.5), 0.25);
  });
});
