import type { IAutoMovieVector3 } from "@automovie/interface";

/** The directions of a way in the axes of the frame that follows it. */
export interface IFrameAxes {
  /** Unit direction in which the frame first moves. */
  readonly forward: IAutoMovieVector3;

  /** Unit up direction of the way, across the forward one. */
  readonly up: IAutoMovieVector3;
}
