import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitMotionTrajectoryInterval } from "./admitMotionTrajectoryInterval";

describe("admitMotionTrajectoryInterval", () => {
  test("admits a forward interval with a positive step", () => {
    assert.doesNotThrow(() => admitMotionTrajectoryInterval(0, 1e-9, 1 / 60));
    assert.doesNotThrow(() => admitMotionTrajectoryInterval(-2, Infinity, 5));
  });

  test("refuses an interval that does not run forward before the step", () => {
    assert.throws(
      () => admitMotionTrajectoryInterval(1, 1, 0),
      /the interval 1 to 1 is not forward/,
    );
    assert.throws(
      () => admitMotionTrajectoryInterval(2, 1, 1),
      /the interval 2 to 1 is not forward/,
    );
  });

  test("refuses a step that is not positive", () => {
    assert.throws(
      () => admitMotionTrajectoryInterval(0, 1, 0),
      /the step 0 is not positive/,
    );
    assert.throws(
      () => admitMotionTrajectoryInterval(0, 1, -0.5),
      /the step -0.5 is not positive/,
    );
  });
});
