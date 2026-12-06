import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { planTimedMotionTrajectory } from "./planTimedMotionTrajectory";

describe("planTimedMotionTrajectory", () => {
  test("returns the timed plan as a success", () => {
    const result = planTimedMotionTrajectory([{ time: 0, x: 0, z: 0 }, { time: 2, x: 0, z: 4 }]);
    assert.ok(result.success);
    assert.ok(Math.abs(result.plan.length - 4) < 1e-12);
  });

  test("returns a refusal as the failure result instead of throwing", () => {
    const result = planTimedMotionTrajectory([{ time: 0, x: 0, z: 0 }]);
    assert.ok(!result.success && result.axis === "samples");
  });
});
