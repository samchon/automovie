import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A limb goal read at a second on the posture so far there.
 */
export type HumanReachTrajectoryRead = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => IAutoMovieHumanLimbGoal;
