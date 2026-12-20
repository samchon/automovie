/**
 * The two ends of a bridge from the current perimeter into a hole.
 */
export interface IPlanarHoleBridge {
  /**
   * Ordinal of the hole in the region's canonical rings.
   */
  hole: number;

  /**
   * Corner ordinal in the current perimeter walk.
   */
  at: number;

  /**
   * Corner ordinal in the hole's ring.
   */
  from: number;
}
