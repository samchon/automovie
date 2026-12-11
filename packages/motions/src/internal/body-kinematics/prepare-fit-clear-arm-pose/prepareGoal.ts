import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Read the goal a posture writes for an arm, if it writes one.
 */
export function prepareGoal(
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal | undefined {
  const left: boolean = side === "left";
  return ({
    limbs,
  }: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal | undefined =>
    left ? limbs.leftArm : limbs.rightArm;
}
