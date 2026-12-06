import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanArmSwing } from "./prepareCarryHumanArmSwing";

function posture(
  joints: IAutoMovieMotionHumanPosture["joints"],
  limbs: IAutoMovieMotionHumanPosture["limbs"] = {},
): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 0.9, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints, limbs };
}

describe("prepareCarryHumanArmSwing", () => {
  test("adds each side's carried abduction to its upper arm and keeps flexion and twist", () => {
    const out = prepareCarryHumanArmSwing({ left: 6, right: 9 })(
      posture({ leftUpperArm: [10, 20, 30], rightUpperArm: [-5, 15, 0], spine: [1, 2, 3] }),
    );
    assert.deepStrictEqual(out.joints, { leftUpperArm: [10, 26, 30], rightUpperArm: [-5, 24, 0], spine: [1, 2, 3] });
  });

  test("leaves an arm with a goal, or an upper arm the posture does not write, as it is", () => {
    const goal = { point: { x: 0, y: 1, z: 0.3 }, bend: { x: 0, y: 0, z: -1 } };
    const out = prepareCarryHumanArmSwing({ left: 6, right: 9 })(
      posture({ leftUpperArm: [10, 20, 30] }, { leftArm: goal }),
    );
    assert.deepStrictEqual(out.joints, { leftUpperArm: [10, 20, 30] });
    assert.equal(out.limbs.leftArm, goal);
  });
});
