import type { IAutoMovieVector3 } from "@automovie/interface";

/** A line that hangs between two points. */
export interface IHangingSpan {
  readonly start: IAutoMovieVector3;
  readonly end: IAutoMovieVector3;

  /** Length of the curve, metres. */
  readonly length: number;

  /** Unit direction in which it leaves the first point. */
  readonly from: IAutoMovieVector3;

  /** Unit direction in which it meets the last one. */
  readonly to: IAutoMovieVector3;

  /** Points on it, both ends included. They are laid at the first read. */
  readonly points: readonly IAutoMovieVector3[];
}
