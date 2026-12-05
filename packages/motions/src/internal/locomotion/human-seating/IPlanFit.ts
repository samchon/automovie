import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

export interface IPlanFit {
  posture: IAutoMovieMotionHumanPosture;
  goal: IAutoMovieVector3;
  material: IAutoMovieMotionHumanContactWindow.IMaterial;
}
