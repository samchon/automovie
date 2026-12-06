import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { prepareMotionProfileTransfer } from "./prepareMotionProfileTransfer";

function joint(from: number, to: number, extra: Partial<Profile.ITransferJoint> = {}): Profile.ITransferJoint {
  return {
    from: { value: from, rate: 0, acceleration: 0 },
    to: { value: to, rate: 0, acceleration: 0 },
    rate: 2,
    acceleration: 1,
    jerk: 1,
    ...extra,
  };
}

describe("prepareMotionProfileTransfer", () => {
  test("refuses no joints, a cap that is not positive, a boundary beyond its cap and a boundary outside the range", () => {
    const none = prepareMotionProfileTransfer({ joints: [], start: 0 });
    assert.ok(!none.success && none.type === "joints");
    const capless = prepareMotionProfileTransfer({ joints: [joint(0, 1, { jerk: 0 })], start: 0 });
    assert.ok(!capless.success && capless.type === "state" && capless.axis === "joints[0].jerk");
    const fast = prepareMotionProfileTransfer({
      joints: [joint(0, 1, { from: { value: 0, rate: 3, acceleration: 0 } })],
      start: 0,
    });
    assert.ok(!fast.success && fast.type === "state" && fast.axis === "joints[0].from");
    const outside = prepareMotionProfileTransfer({ joints: [joint(0, 3, { maximum: 2 })], start: 0 });
    assert.ok(!outside.success && outside.type === "bounds" && outside.value === 3);
  });

  test("stretches the shorter rest-to-rest joint to the slowest joint's 8 s under time synchronization", () => {
    const result = prepareMotionProfileTransfer({ joints: [joint(0, 10), joint(0, 4)], start: 1 });
    assert.ok(result.success);
    assert.equal(result.value.end, 9);
    assert.deepEqual(result.value.arrivals, [9, 9]);
    // A time-scaled symmetric profile passes its midpoint at mid-time.
    assert.ok(Math.abs(result.value.at(1)(5).value - 2) < 1e-12);
    assert.deepEqual(result.value.at(1)(9), { value: 4, rate: 0, acceleration: 0 });
  });

  test("lets each joint arrive at its own minimum without synchronization", () => {
    const result = prepareMotionProfileTransfer({ joints: [joint(0, 10), joint(0, 4)], start: 0, synchronize: "none" });
    assert.ok(result.success);
    assert.equal(result.value.arrivals[0], 8);
    assert.ok(Math.abs(result.value.arrivals[1]! - (1 + Math.sqrt(17))) < 1e-12);
  });

  test("moves phase-synchronized joints along one line: B = 3 - A / 2", () => {
    const result = prepareMotionProfileTransfer({ joints: [joint(0, 10), joint(3, -2)], start: 0, synchronize: "phase" });
    assert.ok(result.success);
    for (const t of [0.5, 2, 4.4, 7.1]) {
      const a = result.value.at(0)(t);
      const b = result.value.at(1)(t);
      assert.ok(Math.abs(b.value - (3 - a.value / 2)) < 1e-12);
    }
  });

  test("refuses a duration below the slowest joint's minimum", () => {
    const result = prepareMotionProfileTransfer({ joints: [joint(0, 10)], start: 0, duration: 6 });
    assert.ok(!result.success && result.type === "duration");
    assert.deepEqual(!result.success && result.feasible, { type: "range", minimum: 8, maximum: null, unit: "s" });
  });
});
