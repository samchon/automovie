import type { IAutoMovieControlRecordDepthRange } from "./IAutoMovieControlRecordDepthRange";

/**
 * Depth as grey linear in the reciprocal of camera distance:
 * `(1 / z - 1 / far) / (1 / near - 1 / far)` clamped to 0 and 1, near bright,
 * black at and beyond `far` and for the background. Where `near` equals `far`,
 * a surface is white.
 *
 * Unlike `relative-inverse`, a range holds for a whole shot and is recorded in
 * metres, so `1 / z = grey * (1 / near - 1 / far) + 1 / far` gives the
 * distance back.
 */
export interface IAutoMovieControlRecordDepthInverse {
  /** The pass. */
  pass: "depth";

  /** Grey linear in reciprocal distance over a metric range. */
  kind: "inverse";

  /**
   * The ranges in frame order, the first from frame 0. Empty when no surface
   * was drawn in any frame.
   */
  ranges: IAutoMovieControlRecordDepthRange[];
}
