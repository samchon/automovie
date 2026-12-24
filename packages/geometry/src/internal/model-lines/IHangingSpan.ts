import type { IAutoMovieVector3 } from "@automovie/interface";

/** A line that hangs between two points. */
export interface IHangingSpan {
  /** Points on it, both ends included. */
  readonly points: readonly IAutoMovieVector3[];

  /** Unit direction in which it leaves the first point. */
  readonly from: IAutoMovieVector3;

  /** Unit direction in which it meets the last one. */
  readonly to: IAutoMovieVector3;
}
