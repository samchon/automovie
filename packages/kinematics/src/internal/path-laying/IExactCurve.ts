import type { Bounds } from "../path-playing/Bounds";
import type { ICurveState } from "./ICurveState";

/** A curve in closed form that a spline has to follow. */
export interface IExactCurve {
  /**
   * The curve at a parameter, as the piece holds it in which `toward` lies. At a knot the pieces on
   * both sides have one value, and their rates may differ.
   */
  readonly read: (at: number, toward: number) => ICurveState;

  /**
   * Greatest sizes of the curve and of its derivatives over the share of an interval that no knot
   * divides, or `null` when they have no bound there.
   */
  readonly bounds: (from: number, to: number) => Bounds | null;
}
