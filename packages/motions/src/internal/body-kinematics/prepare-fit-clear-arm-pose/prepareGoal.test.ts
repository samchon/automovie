import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGoal } from "./prepareGoal";

const left: IAutoMovieHumanLimbGoal = { kind: "world", goal: { x: 0.2, y: 1, z: 0.3 }, bend: "natural" } as IAutoMovieHumanLimbGoal;
const right: IAutoMovieHumanLimbGoal = { kind: "world", goal: { x: -0.2, y: 1, z: 0.3 }, bend: "natural" } as IAutoMovieHumanLimbGoal;

test("reads the named side's arm goal and never the other", () => {
  const posture = { limbs: { leftArm: left, rightArm: right } } as unknown as IAutoMovieMotionHumanPosture;
  assert.equal(prepareGoal("left")(posture), left);
  assert.equal(prepareGoal("right")(posture), right);
});

test("refuses a posture that writes no goal for the named arm", () => {
  const posture = { limbs: { leftArm: left } } as unknown as IAutoMovieMotionHumanPosture;
  assert.throws(() => prepareGoal("right")(posture), /rightArm/);
});
