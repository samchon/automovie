import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * One performer's displayed rows, prepared once on the consumer's frame clock
 * and read by index.
 *
 * Rows are instant-major: instant `(f, s)` holds `P + 1` rows of eight lanes
 * `[tx, ty, tz, a, qx, qy, qz, qw]`. Row 0 is the root frame in world metres,
 * its `a` lane the body's compression in metres. Rows 1 to P are the parts in
 * `order`, each a model-space joint frame (the joint's position and absolute
 * rotation under an identity root), its `a` lane +0. Values are stored exactly
 * as composed, never normalized or sign-flipped.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieDisplayRows {
  /** Frames per second of the consumer's clock. */
  rate: number;

  /** The second of frame 0. */
  start: number;

  /** The count of frames. */
  frames: number;

  /**
   * Each sub-sample's offset within its frame, in frames, increasing from the
   * first, which is 0 when the consumer samples once per frame.
   */
  offsets: Float64Array;

  /** The part of each row after the root, in row order. */
  order: readonly AutoMovieHumanoidBone[];

  /**
   * The lanes of every row, `frames × offsets.length × (order.length + 1) × 8`.
   */
  values: Float64Array;
}
