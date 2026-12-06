import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { squareMotionTransferValue } from "./squareMotionTransferValue";

describe("squareMotionTransferValue", () => {
  test("squares a negative and a fractional value", () => {
    assert.equal(squareMotionTransferValue(-3), 9);
    assert.equal(squareMotionTransferValue(0.5), 0.25);
  });
});
