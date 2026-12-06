import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { formatMotionTrajectoryFailure } from "./formatMotionTrajectoryFailure";

describe("formatMotionTrajectoryFailure", (): void => {
  test("names the instant whose resolution the step fell below", (): void => {
    assert.equal(
      formatMotionTrajectoryFailure(2.5, undefined),
      "integrateMotionTrajectory: the step shrank below the resolution of 2.5 s",
    );
  });

  test("appends the last rejection's kind, step, norms and probe instant", (): void => {
    assert.equal(
      formatMotionTrajectoryFailure(1, {
        kind: "physical",
        step: 0.01,
        rms: 0.5,
        physical: 2,
        probe: { time: 0.25, q: { x: 0, y: 0, z: 0, w: 1 }, w: { x: 0, y: 0, z: 0 }, error: 3 },
      }),
      "integrateMotionTrajectory: the step shrank below the resolution of 1 s; last rejection physical, h 0.01 s, RMS 0.5, physical 2, probe 0.25 s",
    );
  });

  test("names no physical defect or probe that was not evaluated", (): void => {
    // Regression: the message read "physical undefined, probe undefined s".
    assert.equal(
      formatMotionTrajectoryFailure(1, { kind: "rms", step: 0.01, rms: 1.5 }),
      "integrateMotionTrajectory: the step shrank below the resolution of 1 s; last rejection rms, h 0.01 s, RMS 1.5",
    );
  });
});
