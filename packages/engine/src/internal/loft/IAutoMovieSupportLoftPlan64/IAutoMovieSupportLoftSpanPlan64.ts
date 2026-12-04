import type { IAutoMovieConvexSupportLoftSpan } from "@automovie/interface";

import type { IAutoMovieSupportLoftCurve64 } from "./IAutoMovieSupportLoftCurve64";
import type { IAutoMovieSupportLoftStation64 } from "./IAutoMovieSupportLoftStation64";
import type { IAutoMovieSupportLoftInterval64 } from "./IAutoMovieSupportLoftInterval64";

/*
 * Plan for a single cubic support field and its bounded station interval.
 */
export interface IAutoMovieSupportLoftSpanPlan64 {
  /*
   * Authored station interval and support offset coefficients in metres.
   */
  field: IAutoMovieConvexSupportLoftSpan;

  /*
   * Cubic intersections keyed by ascending plane ordinals as `i:j`.
   */
  curves: Map<string, IAutoMovieSupportLoftCurve64>;

  /*
   * Feasible stations in ascending normalized phase, including 0 and 1.
   */
  stations: IAutoMovieSupportLoftStation64[];

  /*
   * Plane triples whose determinant vanishes over the full cubic span.
   */
  continuities: [number, number, number][];

  /*
   * Admitted open intervals between each pair of adjacent stations.
   */
  intervals: IAutoMovieSupportLoftInterval64[];
}
