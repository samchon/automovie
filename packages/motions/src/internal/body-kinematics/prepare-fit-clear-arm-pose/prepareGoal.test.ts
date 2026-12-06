import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareGoal } from "./prepareGoal";

const left: IAutoMovieHumanLimbGoal = { point: { x: 0.2, y: 1, z: 0.3 }, bend: { x: 0.4, y: 1.1, z: 0 } };
const right: IAutoMovieHumanLimbGoal = { point: { x: -0.2, y: 1, z: 0.3 }, bend: { x: -0.4, y: 1.1, z: 0 } };

const base: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

test("reads the named side's arm goal and never the other", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    ...base,
    limbs: { leftArm: left, rightArm: right },
  };
  assert.equal(prepareGoal("left")(posture), left);
  assert.equal(prepareGoal("right")(posture), right);
});

test("refuses a posture that writes no goal for the named arm", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    ...base,
    limbs: { leftArm: left },
  };
  assert.throws(() => prepareGoal("right")(posture), /rightArm/);
});
