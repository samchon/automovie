import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** Knots of a closed contour with its whole phase and the decision that ended their refinement. */
export interface IContourTessellation64 {
  /** Phase-tagged knots in source order. */
  knots: IAutoMovieContourLoftCurves64.IKnot[];

  /**
   * Whole phase of the contour in its declared unit: the phase widths of all spans
   * summed in order. A last span that stays in one place has no knot, so the last knot
   * can end before it.
   */
  period: number;

  /**
   * Whether the knots span a plane, in which case no two neighbours share a place, the
   * last and the first included. Otherwise every control of the source lies on one line
   * or in one place.
   */
  area: boolean;
}
