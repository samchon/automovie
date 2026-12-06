import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { samplePoseVelocityTolerance } from "./samplePoseVelocityTolerance";

describe("samplePoseVelocityTolerance", () => {
  test("grows with the step and shrinks with the decay time", () => {
    const unit: number = samplePoseVelocityTolerance(1, 1);
    assert.ok(unit > 0);
    assert.equal(samplePoseVelocityTolerance(2, 1), 2 * unit);
    assert.equal(samplePoseVelocityTolerance(1, 4), unit / 4);
  });

  test("refuses a step or a decay that is not positive", () => {
    for (const [step, duration] of [
      [0, 1],
      [1, 0],
    ] as const)
      assert.throws(() => samplePoseVelocityTolerance(step, duration), {
        message: "A continued fit's tolerance needs a positive step and decay",
      });
  });
});
