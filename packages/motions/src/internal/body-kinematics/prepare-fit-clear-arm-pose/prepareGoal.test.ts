import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGoal } from "./prepareGoal";

const left: IAutoMovieHumanLimbGoal = { point: { x: 0.2, y: 1, z: 0.3 }, bend: { x: 0.4, y: 1.1, z: 0 } };
const right: IAutoMovieHumanLimbGoal = { point: { x: -0.2, y: 1, z: 0.3 }, bend: { x: -0.4, y: 1.1, z: 0 } };

test("reads the named side's arm goal and never the other", () => {
  const posture = { limbs: { leftArm: left, rightArm: right } } as unknown as IAutoMovieMotionHumanPosture;
  assert.equal(prepareGoal("left")(posture), left);
  assert.equal(prepareGoal("right")(posture), right);
});

test("refuses a posture that writes no goal for the named arm", () => {
  const posture = { limbs: { leftArm: left } } as unknown as IAutoMovieMotionHumanPosture;
  assert.throws(() => prepareGoal("right")(posture), /rightArm/);
});
