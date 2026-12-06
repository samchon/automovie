import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareStepLimit } from "./prepareStepLimit";

describe("prepareStepLimit", () => {
  test("lets a probe travel the pace over each interval, millimetres, less the tolerance", () => {
    const limit = prepareStepLimit({ times: [0, 0.1, 0.3], speed: (): number => 1.5 });
    assert.ok(Math.abs(limit(0) - (150 - HUMAN_ARM_TRAJECTORY_TOLERANCE)) < 1e-9);
    assert.ok(Math.abs(limit(1) - (300 - HUMAN_ARM_TRAJECTORY_TOLERANCE)) < 1e-9);
  });

  test("reads a changing pace at the interval's middle", () => {
    // 2 m/s at 0.25 s over 0.1 s.
    const limit = prepareStepLimit({ times: [0.2, 0.3], speed: (t: number): number => 8 * t });
    assert.ok(Math.abs(limit(0) - (200 - HUMAN_ARM_TRAJECTORY_TOLERANCE)) < 1e-9);
  });
});
