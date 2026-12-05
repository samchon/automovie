import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

export interface IPlanTrialResult {
  posture: IAutoMovieMotionHumanPosture;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
}
