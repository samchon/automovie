import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One boundary segment at the cut height, in world metres.
 */
export interface IBuiltSpaceSliceSegment {
  /**
   * One end.
   */
  from: IAutoMovieVector3;

  /**
   * The other end, equal to `from` for a point.
   */
  to: IAutoMovieVector3;
}
