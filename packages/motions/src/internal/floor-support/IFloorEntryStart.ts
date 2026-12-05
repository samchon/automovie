import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * Where a floor law starts.
 */
export interface IFloorEntryStart {
  /**
   * The standing posture the law measures from: the stance it stands in, or
   * one over the entry when it does not stand.
   */
  standing: IAutoMovieMotionHumanPosture;

  /**
   * The displayed entry the way down blends from; null when the body enters
   * standing, since the law's own way down starts there.
   */
  entered: IAutoMovieMotionHumanPosture | null;
}
