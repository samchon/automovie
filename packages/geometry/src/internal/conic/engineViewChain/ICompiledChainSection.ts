/**
 * Flat structure-of-arrays (SoA) cache for a prepared view chain section.
 *
 * Pre-unpacks arc spans, control coordinates and middle weights into
 * contiguous typed arrays. A field needs sidedness only for a ray
 * exactly on a join.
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

  /** 0 for equal curvatures, 1 for a jump and 2 for an unread field join. */
  sidedJoin: Uint8Array | undefined;
}
