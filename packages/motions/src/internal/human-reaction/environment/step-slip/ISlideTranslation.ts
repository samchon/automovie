import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** Prepared rigid translation and optional zero-speed turn on its clock. */
export interface ISlideTranslation {
  position: IAutoMovieMotionHumanPreparedCurve;
  turn?: number;
}
