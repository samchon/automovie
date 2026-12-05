import type { IAutoMovieSupportLoftSpanPlan64 } from "./IAutoMovieSupportLoftSpanPlan64";

/**
 * Call-local algebraic partition of a convex support loft.
 *
 * It borrows the original metre fields and unit normals until emission ends.
 */
export interface IAutoMovieSupportLoftPlan64 {
  /** Support normals in registry order. */
  normals: readonly (readonly [number, number])[];

  /** Polynomial fields and their event partitions, in station order. */
  spans: IAutoMovieSupportLoftSpanPlan64[];

  /** Feasible interior event stations, excluding endpoints. */
  events: number;

  /** Ruled-face interpolation bound in metres within the partition. */
  tolerance: number;
}
