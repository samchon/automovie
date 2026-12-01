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
import { prepareHumanTouchLaidRest } from "./humanTouchLaidRest";

/*
 * How far the arm leaves a vessel off upright at one facing, degrees.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector, whose along direction is the vessel's axis.
 * Returns: The reader of the tilt of the reached hand's vessel axis from the
 * world's up, from the posture the arm is solved on, the region, the elbow's
 * hint, world, and the level world direction the effector faces against.
 */
export function prepareHumanTouchUprightTilt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  read?: ReturnType<typeof prepareHumanDrinkingArmRead>,
): (
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  facing: IAutoMovieVector3,
) => number {
  const laid: ReturnType<typeof prepareHumanTouchLaidRest> =
    prepareHumanTouchLaidRest(body, side, effector, "up", "upright");
  const tilt: (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ) => number =
    read === undefined
      ? (posture, goal) =>
          readHumanDrinkingArm(body, posture, side, goal, false).tilt
      : (posture, goal) => read(posture, goal, false).tilt;
  return (
    posture: IAutoMovieMotionHumanPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
    hint: IAutoMovieVector3,
    facing: IAutoMovieVector3,
  ): number => tilt(posture, laid(posture, place, hint, facing));
}
