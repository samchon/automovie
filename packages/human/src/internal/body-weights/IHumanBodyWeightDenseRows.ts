/**
 * Flat CSR storage for un-truncated transferred and inpainted body weight rows.
 *
 * Keeps every vertex's palette slots and normalized weights in contiguous typed
 * arrays so body transfer, inpainting and packing avoid per-vertex
 * `Map` allocations.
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
   * Vertices that no weight reached along the surface, ascending. Each has the
   * row of the nearest vertex with one.
   */
  borrowed: readonly number[];
}
