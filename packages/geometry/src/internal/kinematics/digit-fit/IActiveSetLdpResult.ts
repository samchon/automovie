/**
 * Result of solving a strictly convex active-set least-distance quadratic
 * program `min 0.5 (h - h_unc)^T H (h - h_unc)` subject to `C h + c <= 0`.
 *
 * Source: `darnstrom/daqp@23adf78c95` (MIT), `src/daqp.c:1-180`.
 */
export type IActiveSetLdpResult =
  | {
      readonly status: "optimal";

      /** KKT-optimal primal step `h` in free-variable coordinates. */
      readonly h: number[];

      /** Constraint row indices active at the KKT optimum. */
      readonly active: number[];

      /** Number of dual active-set pivots performed. */
      readonly pivots: number;
    }
  | {
      readonly status: "infeasible";

      /** Number of dual active-set pivots performed before infeasibility or cap. */
      readonly pivots: number;
    };
