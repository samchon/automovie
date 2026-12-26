/**
 * Trim the corners of each selected convex cell in its own frame.
 *
 * Keep a vertex that alone sets an axial extreme. Without a feature, apply
 * the cut to every cell of the part. If any cell cannot be cut, keep them all
 * as drawn and report the cause.
 */
export interface IAutoMovieModelDrawingTruncate {
  /** Cut along the existing edges. */
  readonly type: "truncate";

  /**
   * Fraction of the edge to remove at each end that can be cut.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 0.5
   */
  readonly share: number;
}
