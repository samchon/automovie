import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanDrinkingArmRead } from "./prepareHumanDrinkingArmRead";
import { readHumanDrinkingArm } from "./readHumanDrinkingArm";
import { humanTouchLaidRest } from "./humanTouchLaidRest";

/*
 * How far the arm leaves a vessel off upright at one facing, degrees.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter effector: The effector, whose along direction is the vessel's axis.
 * Parameter place: The region.
 * Parameter hint: The elbow's hint, world.
 * Parameter facing: The level world direction the effector faces against.
 * Returns: The tilt of the reached hand's vessel axis from the world's up.
 */
export function humanTouchUprightTilt(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  facing: IAutoMovieVector3,
  read?: ReturnType<typeof prepareHumanDrinkingArmRead>,
): number {
  const goal: IAutoMovieHumanLimbGoal = humanTouchLaidRest(
    body,
    posture,
    side,
    effector,
    place,
    "up",
    hint,
    "upright",
    facing,
  );
  return read === undefined
    ? readHumanDrinkingArm(body, posture, side, goal, false)
        .tilt
    : read(posture, goal, false).tilt;
}
