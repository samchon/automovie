/**
 * Callable triangle-plane observation with optional reusable scalar chart
 * preparation.
 */

export namespace IAutoMovieMeshPlaneCut {
  /**
   * Prepared vertex heights shared with the caller's own topology: the cut
   * reads signs and edge fractions from height minus level instead of
   * reprojecting the plane.
   */
  export interface IScalarChart {
    /** Aligned original-vertex scalar heights for this observation. */
    heights: readonly number[];
    /** Signed station coordinate whose threshold defines the slice. */
    level: number;
  }
}
