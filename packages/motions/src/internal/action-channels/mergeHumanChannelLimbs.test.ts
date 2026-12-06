import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { mergeHumanChannelLimbs } from "./mergeHumanChannelLimbs";

/** A limb goal at a height, told apart by identity. */
function goal(y: number): IAutoMovieHumanLimbGoal {
  return { point: { x: 0, y, z: 0 }, bend: { x: 0, y, z: 1 } };
}

test("takes each claimed limb's goal from the written posture and the others from the base", () => {
  const base: IAutoMovieMotionHumanPosture["limbs"] = {
    leftArm: goal(1),
    rightArm: goal(2),
    leftLeg: goal(3),
  };
  const written: IAutoMovieMotionHumanPosture["limbs"] = {
    leftArm: goal(4),
    rightLeg: goal(5),
  };
  const merged: IAutoMovieMotionHumanPosture["limbs"] = mergeHumanChannelLimbs(
    { leftArm: true, rightArm: true, leftLeg: false, rightLeg: true },
    base,
    written,
  );
  assert.equal(merged.leftArm, written.leftArm);
  assert.equal(merged.leftLeg, base.leftLeg);
  assert.equal(merged.rightLeg, written.rightLeg);
  // A claimed limb the written posture leaves free has no goal, and holds no
  // key for it.
  assert.deepEqual(Object.keys(merged), ["leftArm", "leftLeg", "rightLeg"]);
});
