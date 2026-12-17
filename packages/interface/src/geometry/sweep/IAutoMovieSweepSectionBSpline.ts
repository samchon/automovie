import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/**
 * Closed uniform cubic B-spline described by a cyclic control polygon.
 *
 * The uniform cubic control polygon gives the curve of a compatible
 * subdivision limit ring.
 */
export interface IAutoMovieSweepSectionBSpline {
  /** Selects closed uniform cubic B-spline evaluation. */
  type: "bspline";

  /**
   * At least three finite section-plane controls in cyclic order, with the
   * closing connection implicit.
   *
   * @minItems 3
   */
  points: IAutoMovieSweepSection.IPoint[];
}
