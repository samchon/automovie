import type { IAutoMovieConicApproximation } from "./IAutoMovieConicApproximation";
import type { IAutoMovieRegisteredConicArc } from "./IAutoMovieRegisteredConicArc";

/** Fitted arcs for all or part of the supplied source domain. */
export interface IAutoMovieConicApproximationFitted
  extends IAutoMovieConicApproximation.IObservation {
  /** `complete` covers the domain. `partial` omits unresolved intervals. */
  success: true;

  /**
   * Whether the arcs cover the whole supplied domain or omit the intervals
   * that `diagnostics` reports unresolved.
   */
  type: "complete" | "partial";

  /** Arc coefficients in source interval order. */
  arcs: readonly [
    IAutoMovieRegisteredConicArc,
    ...IAutoMovieRegisteredConicArc[],
  ];

  /** Maximum sampled error of the admitted arcs in millimetres. */
  maximumSampleErrorMm: number;

  /** True only when the method proves a continuous error bound. */
  certified: boolean;
}
