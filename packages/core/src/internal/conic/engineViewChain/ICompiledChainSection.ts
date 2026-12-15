/**
 * Flat structure-of-arrays (SoA) cache for a prepared view chain section.
 *
 * Pre-unpacks arc spans, control coordinates, middle weights and join
 * sidedness into contiguous typed arrays so `read`, `point`, `ringPoints`,
 * `jet1` and `jets` evaluate rays without heap allocations or nested tuple
 * dereferences.
 */
export interface ICompiledChainSection {
  /** Number of arcs in the chain. */
  readonly count: number;

  /** Unwrapped phase where arc 0 begins, radians. */
  readonly first: number;

  /** Start phase of each arc, radians. */
  readonly spanStart: Float64Array;

  /**
   * Contiguous per-arc solver parameters packed at stride 8 (64 bytes per arc):
   * `[spanEnd, p0x, p0y, ax, ay, p2x, p2y, weight]`.
   */
  readonly arcs: Float64Array;

  /** `1` when join `j` has discontinuous curvature (`before !== after`), else `0`. */
  readonly sidedJoin: Uint8Array;
}
