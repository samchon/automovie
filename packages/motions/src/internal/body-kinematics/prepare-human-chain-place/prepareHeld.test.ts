import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeld } from "./prepareHeld";

test("reads whether the posture holds a goal for that limb alone", () => {
  const goal = { point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 } };
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { leftArm: goal, rightLeg: goal };
  assert.deepEqual(
    (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const).map((limb) => prepareHeld(limb)(limbs)),
    [true, false, false, true],
  );
});
