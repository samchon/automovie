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

  /** End phase of each arc, radians. */
  readonly spanEnd: Float64Array;

  /** Start control point u-coordinate of each arc, mm. */
  readonly p0x: Float64Array;

  /** Start control point v-coordinate of each arc, mm. */
  readonly p0y: Float64Array;

  /** Middle control point u-coordinate of each arc, mm. */
  readonly ax: Float64Array;

  /** Middle control point v-coordinate of each arc, mm. */
  readonly ay: Float64Array;

  /** End control point u-coordinate of each arc, mm. */
  readonly p2x: Float64Array;

  /** End control point v-coordinate of each arc, mm. */
  readonly p2y: Float64Array;

  /** Middle rational weight `w = rho / (1 - rho)` of each arc. */
  readonly weight: Float64Array;

  /** `1` when join `j` has discontinuous curvature (`before !== after`), else `0`. */
  readonly sidedJoin: Uint8Array;
}
