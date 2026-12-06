import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { planMotionTrajectoryLegs } from "./planMotionTrajectoryLegs";

const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 10 }],
  cruise: 2,
  acceleration: 1,
  deceleration: 1,
};

describe("planMotionTrajectoryLegs", () => {
  test("returns the laid plan as a success", () => {
    const result = planMotionTrajectoryLegs(trajectory);
    assert.ok(result.success);
    assert.equal(result.plan.length, 10);
  });

  test("returns a refusal as the failure result instead of throwing", () => {
    const result = planMotionTrajectoryLegs({ ...trajectory, legs: [] });
    assert.ok(!result.success && result.axis === "trajectory.legs");
  });
});
