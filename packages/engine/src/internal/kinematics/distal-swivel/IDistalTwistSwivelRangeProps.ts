import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IDistalTwistSwivelRangeProps {
  /** The mid segment's twist axis in its own articulation frame, unit. */
  axis: IAutoMovieVector3;

  /**
   * The direction the twisted carried axis must be perpendicular to for the
   * end joint's twist to read its zero or its zero plus a half turn, in the
   * mid segment's twisted frame.
   */
  normal: IAutoMovieVector3;

  /**
   * The direction the twisted carried axis must have a positive component on
   * for the reading to be the zero itself, same frame.
   */
  ahead: IAutoMovieVector3;

  /**
   * The mid segment's twist range about `axis`, rest-relative degrees, the
   * lesser first.
   */
  range: readonly [number, number];
}
