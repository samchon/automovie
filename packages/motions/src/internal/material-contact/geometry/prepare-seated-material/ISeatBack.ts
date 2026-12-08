import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The `back` of `ISeat`. */
export interface ISeatBack {
  /**
   * Named receiving backrest.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;
  /**
   * Signed upper-back clearance at the entry's backrest.
   */
  bearing(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
}
