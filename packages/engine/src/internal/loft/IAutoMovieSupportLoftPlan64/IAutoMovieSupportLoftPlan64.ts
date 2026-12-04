import type { IAutoMovieSupportLoftSpanPlan64 } from "./IAutoMovieSupportLoftSpanPlan64";

/*
 * Call-local algebraic partition of a convex support loft. The plan borrows the
 * original metre fields and dimensionless normals until emission ends.
 */
export interface IAutoMovieSupportLoftPlan64 {
  /*
   * Support normals in registry order.
   */
  normals: readonly (readonly [number, number])[];

  /*
   * Polynomial fields and their feasible event partitions in station order.
   */
  spans: IAutoMovieSupportLoftSpanPlan64[];

  /*
   * Feasible interior event stations, excluding endpoints.
   */
  events: number;

  /*
   * Ruled-face interpolation bound in metres within the event partition.
   */
  tolerance: number;
}
