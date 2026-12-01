import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Read the goal as the action plan perceives it at this local second.
 */
export function humanArmObservationAim(
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): IAutoMovieHumanLimbGoal {
  return (carry.perceived ?? carry.goal)(
    posture,
    seconds,
    projection,
  );
}
