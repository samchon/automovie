import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { readHumanArmMotionBoundMargins } from "./readHumanArmMotionBoundMargins";

describe("readHumanArmMotionBoundMargins", () => {
  const refusal: number = HUMAN_ARM_TRAJECTORY_TOLERANCE + HUMAN_ARM_TRAJECTORY_SKIN;

  test("reads each bucket's distance below the refusal", () => {
    assert.deepEqual(readHumanArmMotionBoundMargins({ values: [refusal - 3, refusal, refusal + 2] }), [3, 0, -2]);
  });

  test("leaves a bucket with no noted bound unbounded, and one with no bound shut", () => {
    assert.deepEqual(readHumanArmMotionBoundMargins({ values: [-Infinity, Infinity] }), [Infinity, -Infinity]);
  });
});
