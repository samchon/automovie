/**
 * Every weight of each vertex, before the smallest are dropped.
 *
 * The slots and the normalized weights of all vertices stand one after the other in typed
 * arrays, so no vertex needs a `Map` of its own.
 */
export interface IHumanBodyWeightDenseRows {
  /** Start offset in `slots` and `weights` per vertex, or `-1` when absent. */
  starts: Int32Array;
  /** Number of entries for each vertex (`0` when absent). */
  counts: Int32Array;
  /** Contiguous palette slot indices across all populated rows. */
  slots: Int32Array;
  /** Contiguous normalized joint weights aligned with `slots`. */
  weights: Float64Array;
  /** Active element count in `slots` and `weights`. */
  length: number;
  /**
   * One vertex of each piece of skin that sees no bone from inside the body. Such a piece
   * takes its heat from its nearest bones.
   */
  borrowed: readonly number[];
}
