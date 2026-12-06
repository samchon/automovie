import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { requirePositiveMotionProfileValue } from "./requirePositiveMotionProfileValue";

describe("requirePositiveMotionProfileValue", () => {
  test("passes a positive cap through unchanged, including the least subnormal and infinity", () => {
    assert.equal(requirePositiveMotionProfileValue("rate", 3.25), 3.25);
    assert.equal(requirePositiveMotionProfileValue("rate", Number.MIN_VALUE), Number.MIN_VALUE);
    assert.equal(requirePositiveMotionProfileValue("rate", Infinity), Infinity);
  });

  test("refuses zero and a negative cap, naming the cap", () => {
    assert.throws(() => requirePositiveMotionProfileValue("jerk", 0), /jerk 0 is not positive/);
    assert.throws(() => requirePositiveMotionProfileValue("acceleration", -1), /acceleration -1 is not positive/);
  });
});
