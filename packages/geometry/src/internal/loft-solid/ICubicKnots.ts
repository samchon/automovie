import type { ICubicKnotWeights } from "./ICubicKnotWeights";

/** Cubic through values at given knots, as factored direct solves and lazy value weights. */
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

  /**
   * Solve second derivatives at all knots directly for `stride` packed channels in O(n * stride)
   * using the pre-factored tridiagonal or cyclic-tridiagonal system.
   */
  solve?(
    values: Float64Array,
    stride: number,
  ): { readonly starts: Float64Array; readonly ends: Float64Array };

  /**
   * Evaluate `places` in O(1) per sample from packed knot `values` and solved `starts`/`ends`.
   */
  evaluate?(
    values: Float64Array,
    starts: Float64Array,
    ends: Float64Array,
    stride: number,
    places: readonly (readonly [interval: number, share: number])[],
    outValues: Float64Array,
    outSlopes?: Float64Array,
  ): void;
}
