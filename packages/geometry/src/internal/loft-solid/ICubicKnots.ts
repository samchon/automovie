import type { ICubicKnotWeights } from "./ICubicKnotWeights";

/** Cubic through values at given knots, as weights of the values. */
export interface ICubicKnots {
  /** Weights of the second derivative at each knot. It runs straight from one knot to the next. */
  readonly bend: readonly Float64Array[];

  /**
   * Weigh the values for places on the cubic.
   *
   * @param places Interval after a knot and the share of it.
   */
  weigh(places: readonly (readonly [interval: number, share: number])[]): ICubicKnotWeights;
}
