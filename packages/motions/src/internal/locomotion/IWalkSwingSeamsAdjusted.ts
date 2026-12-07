import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A swinging leg's goal and the joints, carried over the seams.
 */
export interface IWalkSwingSeamsAdjusted {
  goal: IAutoMovieHumanLimbGoal;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
