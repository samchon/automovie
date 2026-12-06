import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { refuseMotionTransferBounds } from "./refuseMotionTransferBounds";

const joint: Profile.ITransferJoint = {
  from: { value: 0, rate: 0, acceleration: 0 },
  to: { value: 1, rate: 0, acceleration: 0 },
  rate: 1,
  acceleration: 1,
  jerk: 1,
  minimum: -1,
  maximum: 2,
};

describe("refuseMotionTransferBounds", () => {
  test("admits travel inside the range, including its ends, and any travel without a range", () => {
    assert.equal(refuseMotionTransferBounds(joint, 0, -1, 2), undefined);
    const { minimum, maximum, ...free } = joint;
    assert.equal(refuseMotionTransferBounds(free, 0, -1e9, 1e9), undefined);
  });

  test("names the low side first when travel crosses below the range", () => {
    const refusal = refuseMotionTransferBounds(joint, 3, -1.5, 2.5);
    assert.equal(refusal?.type, "bounds");
    assert.equal(refusal?.axis, "joints[3]");
    assert.equal(refusal?.value, -1.5);
    assert.deepEqual(refusal?.feasible, { type: "range", minimum: -1, maximum: 2, unit: "unit" });
  });

  test("names the high side and leaves a missing bound null", () => {
    const { minimum, ...upper } = joint;
    const refusal = refuseMotionTransferBounds(upper, 1, 0, 2.5);
    assert.equal(refusal?.value, 2.5);
    assert.deepEqual(refusal?.feasible, { type: "range", minimum: null, maximum: 2, unit: "unit" });
  });
});
