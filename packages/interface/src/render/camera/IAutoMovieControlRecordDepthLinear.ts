import type { IAutoMovieControlRecordDepthRange } from "./IAutoMovieControlRecordDepthRange";

/**
 * Depth as grey linear in camera distance: `(far - z) / (far - near)` clamped
 * to 0 and 1, near bright, black at and beyond `far` and for the background.
 * Where `near` equals `far`, a surface is white.
 *
 * A range holds for a whole shot, so a surface at one distance keeps its grey
 * through the shot, and `z = far - grey * (far - near)` gives the distance
 * back.
 */
export interface IAutoMovieControlRecordDepthLinear {
  /** The pass. */
  pass: "depth";

  /** Grey linear in distance over a metric range. */
  kind: "linear";

  /**
   * The ranges in frame order, the first from frame 0. Empty when no surface
   * was drawn in any frame.
   */
  ranges: IAutoMovieControlRecordDepthRange[];
}
