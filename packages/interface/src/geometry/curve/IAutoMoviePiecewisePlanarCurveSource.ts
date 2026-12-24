import type { IAutoMoviePlanarCurveSource } from "../../index";

/**
 * Borrowed planar evaluator augmented with interior source-knot observation
 * locations.
 *
 * Supply observation knots in the original parameter. Use the inherited breaks
 * to identify nonsmooth boundaries that must form separate charts.
 */
export interface IAutoMoviePiecewisePlanarCurveSource extends IAutoMoviePlanarCurveSource {
  /**
   * Source piece boundaries strictly inside the domain, used for observation
   * coverage rather than compulsory fitted splits.
   */
  knots: readonly number[];

  /**
   * Polynomial degree of both coordinates between neighbouring knots and
   * breaks, when the source is piecewise polynomial. A lower degree on some
   * intervals is included. With it a fit can bound its error everywhere; without
   * it the distance to an interpolant is only measured.
   *
   * @type int32
   * @minimum 0
   * @maximum 11
   */
  degree?: number;
}
