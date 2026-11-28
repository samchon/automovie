/**
 * Callable triangle-plane observation with optional reusable scalar chart
 * preparation.
 */

export namespace IAutoMovieMeshPlaneCut {
  export type IScalarChart = {
    /** Aligned original-vertex scalar heights for this observation. */
    heights: readonly number[];
    /** Signed station coordinate whose threshold defines the slice. */
    level: number;
  };
}
