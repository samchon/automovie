import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { prepareMovingMotionProfileTransfer } from "./prepareMovingMotionProfileTransfer";

function joint(from: Profile.ITransferState, to: Profile.ITransferState, bounds: Partial<Profile.ITransferJoint> = {}): Profile.ITransferJoint {
  return { from, to, rate: 2, acceleration: 1, jerk: 1, ...bounds };
}

describe("prepareMovingMotionProfileTransfer", () => {
  test("synchronizes moving joints in time so both arrive together at their targets", () => {
    const joints: Profile.ITransferJoint[] = [
      joint({ value: 0, rate: 1, acceleration: 0 }, { value: 5, rate: 0, acceleration: 0 }),
      joint({ value: 0, rate: 0, acceleration: 0 }, { value: 1, rate: 0.5, acceleration: 0 }),
    ];
    const result = prepareMovingMotionProfileTransfer({ joints, start: 1 });
    assert.ok(result.success);
    const plan = result.value;
    assert.equal(plan.arrivals[0], plan.end);
    assert.equal(plan.arrivals[1], plan.end);
    joints.forEach(({ from, to }, i) => {
      assert.deepEqual(plan.at(i)(1), from);
      const arrived = plan.at(i)(plan.end);
      assert.ok(Math.abs(arrived.value - to.value) < 1e-8 && Math.abs(arrived.rate - to.rate) < 1e-8);
    });
  });

  test("keeps phase-synchronized collinear joints on one line: B - 1 = 2 A", () => {
    const result = prepareMovingMotionProfileTransfer({
      joints: [
        joint({ value: 0, rate: 0.5, acceleration: 0 }, { value: 4, rate: 0, acceleration: 0 }),
        joint({ value: 1, rate: 1, acceleration: 0 }, { value: 9, rate: 0, acceleration: 0 }),
      ],
      start: 0,
      synchronize: "phase",
    });
    assert.ok(result.success);
    for (const t of [0.3, 1.1, 2.7, result.value.end * 0.9]) {
      const a = result.value.at(0)(t);
      const b = result.value.at(1)(t);
      assert.ok(Math.abs(b.value - 1 - 2 * a.value) < 1e-12);
      assert.ok(Math.abs(b.rate - 2 * a.rate) < 1e-12);
    }
  });

  test("refuses phase synchronization of noncollinear boundaries", () => {
    const result = prepareMovingMotionProfileTransfer({
      joints: [
        joint({ value: 0, rate: 1, acceleration: 0 }, { value: 4, rate: 0, acceleration: 0 }),
        joint({ value: 0, rate: 1, acceleration: 0 }, { value: 8, rate: 0, acceleration: 0 }),
      ],
      start: 0,
      synchronize: "phase",
    });
    assert.equal(result.success, false);
    assert.equal(!result.success && result.type, "phase");
  });

  test("refuses a duration below the minimum, reporting that minimum", () => {
    const result = prepareMovingMotionProfileTransfer({
      joints: [joint({ value: 0, rate: 1, acceleration: 0 }, { value: 5, rate: 0, acceleration: 0 })],
      start: 0,
      duration: 0.1,
    });
    assert.ok(!result.success && result.type === "duration");
    assert.ok(!result.success && result.feasible !== null && result.feasible.minimum! > 0.1);
  });

  test("refuses travel that must overshoot the joint's range", () => {
    // At 2 m/s under a 1 m/s^2, 1 m/s^3 cap the joint cannot stop within 0.4 m.
    const result = prepareMovingMotionProfileTransfer({
      joints: [joint({ value: 0, rate: 2, acceleration: 0 }, { value: 0.1, rate: 0, acceleration: 0 }, { maximum: 0.5 })],
      start: 0,
    });
    assert.ok(!result.success && result.type === "bounds");
  });
});
