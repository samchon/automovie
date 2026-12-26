import type { ICurveStretch } from "../least-work/ICurveStretch";

/** A curve over an interval, prepared so that its movement between any two seconds is read. */
export interface ICurveTrack {
  /** Number of components of the curve. */
  readonly width: number;

  /** The begin of the interval, the knots inside and its end, rising, each once. */
  readonly knots: Float64Array;

  /** The one cubic of each component between two neighbours of `knots`. */
  readonly stretches: readonly ICurveStretch[];

  /**
   * The way that each component has covered from the begin of the interval to each knot,
   * `width` numbers for a knot.
   */
  readonly ways: Float64Array;

  /** In how many stretches before each knot each component moves, in the same order. */
  readonly moved: Int32Array;

  /** Precomputed per-stretch max value norm (`curveVariation(s)[0]`). */
  readonly maxVal: Float64Array;

  /** Precomputed per-stretch max 1st derivative norm (`curveVariation(s)[1]`). */
  readonly maxRate1: Float64Array;

  /** Precomputed per-stretch max 2nd derivative norm (`curveVariation(s)[2]`). */
  readonly maxRate2: Float64Array;

  /** Prefix sum of `stretch.seconds * maxRate1[i]` (length `stretches.length + 1`). */
  readonly prefixRate1Area: Float64Array;

  /** Precomputed per-stretch attitude turning rate bound (for `width === 4`, else `null`). */
  readonly attRate1: Float64Array | null;

  /** Precomputed per-stretch attitude 2nd-derivative bound (for `width === 4`, else `null`). */
  readonly attRate2: Float64Array | null;

  /** Prefix sum of `stretch.seconds * attRate1[i]` (for `width === 4`, else `null`). */
  readonly prefixAttRate1Area: Float64Array | null;

  /** Precomputed per-stretch initial quaternion norm `hypot(c0, c4, c8, c12)` (for `width === 4`, else `null`). */
  readonly quatNorm0: Float64Array | null;
}
