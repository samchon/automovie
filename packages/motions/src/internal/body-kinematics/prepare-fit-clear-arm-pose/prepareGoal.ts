import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

/**
 * Prepare the goal a posture writes for an arm, refused where it writes none.
 */
export function prepareGoal(
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const left: boolean = side === "left";
  return ({
    limbs,
  }: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const found: IAutoMovieHumanLimbGoal | undefined = left
      ? limbs.leftArm
      : limbs.rightArm;
    if (found === undefined)
      throw new Error(`The posture writes no ${side}Arm goal to fit`);
    return found;
  };
}
