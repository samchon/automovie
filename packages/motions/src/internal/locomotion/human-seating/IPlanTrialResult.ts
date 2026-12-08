import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A trial seated posture and the material it bears on, if any.
 */
export interface IPlanTrialResult {
  posture: IAutoMovieMotionHumanPosture;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
}
