import type { ICubicKnotWeights } from "./ICubicKnotWeights";

/** Cubic through values at given knots, as weights of the values. */
export interface ICubicKnots {
  /**
   * Weights of the second derivative at each knot, for the curve that leaves it and for the
   * one that reaches it. They differ at a turn alone. Between two knots it runs straight.
   */
  readonly starts: readonly Float64Array[];
  readonly ends: readonly Float64Array[];

  /**
   * Weigh the values for places on the cubic.
   *
   * @param places Interval after a knot and the share of it.
   * @param derivatives When false, leave the slope rows empty.
   */
  weigh(
    places: readonly (readonly [interval: number, share: number])[],
    derivatives?: boolean,
  ): ICubicKnotWeights;
}
