import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

/*
 * Read the goal as the action plan perceives it at this local second.
 */
export function humanArmObservationAim(
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): IAutoMovieHumanLimbGoal {
  return (carry.perceived ?? carry.goal)(
    posture,
    seconds,
    source,
    projection,
  );
}
