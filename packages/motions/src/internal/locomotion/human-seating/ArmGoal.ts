import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Reads one arm's limb goal from a seated posture.
 */
export type ArmGoal = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieHumanLimbGoal;
