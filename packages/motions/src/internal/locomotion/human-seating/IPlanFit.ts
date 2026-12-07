import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A fitted seated posture, its seat goal and the material it bears on.
 */
export interface IPlanFit {
  posture: IAutoMovieMotionHumanPosture;
  goal: IAutoMovieVector3;
  material: IAutoMovieMotionHumanContactWindow.IMaterial;
}
