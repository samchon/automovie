import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { createConstantMotionTransfer } from "./createConstantMotionTransfer";

describe("createConstantMotionTransfer", () => {
  const moving: Profile.ITransferJoint = {
    from: { value: 0, rate: 2, acceleration: 0 },
    to: { value: 6, rate: 2, acceleration: 0 },
    rate: 2,
    acceleration: 1,
    jerk: 1,
  };

  test("carries a constant rate unforced over the interval", () => {
    const solution = createConstantMotionTransfer(moving, 3);
    assert.ok(solution);
    assert.equal(solution.end, 3);
    assert.deepEqual(solution.at(1.5), { value: 3, rate: 2, acceleration: 0 });
  });

  test("holds a state for zero time", () => {
    const still: Profile.ITransferJoint = { ...moving, from: { value: 1, rate: 0, acceleration: 0 }, to: { value: 1, rate: 0, acceleration: 0 } };
    const solution = createConstantMotionTransfer(still, 0);
    assert.equal(solution?.end, 0);
    assert.deepEqual(solution?.at(0), { value: 1, rate: 0, acceleration: 0 });
  });

  test("refuses an interval whose constant rate misses the target", () => {
    assert.equal(createConstantMotionTransfer({ ...moving, to: { ...moving.to, value: 5 } }, 3), undefined);
  });
});
