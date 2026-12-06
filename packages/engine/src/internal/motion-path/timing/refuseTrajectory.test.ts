import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";
import { refuseTrajectory } from "./refuseTrajectory";

describe("refuseTrajectory", () => {
  test("throws the typed failure with the axis, value, reason, fix and no feasible range by default", () => {
    try {
      refuseTrajectory("legs[2].radius", -1, "the radius is negative", "Give a positive radius.");
      assert.fail("no refusal");
    } catch (error) {
      assert.ok(error instanceof MotionTrajectoryFailure);
      assert.deepEqual(error.failure, {
        success: false,
        axis: "legs[2].radius",
        value: -1,
        feasible: null,
        reason: "the radius is negative",
        fix: "Give a positive radius.",
      });
      assert.equal(error.message, "legs[2].radius: the radius is negative");
    }
  });
});
