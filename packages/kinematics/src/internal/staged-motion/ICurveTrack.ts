import type { ICurveStretch } from "../least-work/ICurveStretch";

/** A curve over an interval, prepared so that its movement between any two seconds is read. */
export interface ICurveTrack {
  /** Number of components of the curve. */
  readonly width: number;

  /** The begin of the interval, the knots inside and its end, rising, each once. */
  readonly knots: Float64Array;

  /** Last endpoint ranks, shared by the tracks on this clock only. */
  readonly span: {
    from: number;
    to: number;
    first: number;
    last: number;
    /** Share changed endpoints only within a prepared travel reader. */
    search?: (track: ICurveTrack, from: number, to: number) => void;
  };

  /** The one cubic of each component between two neighbours of `knots`. */
  readonly stretches: readonly ICurveStretch[];

  /** One row per component, with the variation of each stretch. */
  readonly ways: readonly Float64Array[];

  /** In how many stretches before each knot each component moves, in the same order. */
  readonly moved: Int32Array;

  /** Precomputed per-stretch max value norm (`curveVariation(s)[0]`). */
  readonly maxVal: Float64Array;

  /** Precomputed per-stretch max 1st derivative norm (`curveVariation(s)[1]`). */
  readonly maxRate1: Float64Array;

  /** Precomputed per-stretch max 2nd derivative norm (`curveVariation(s)[2]`). */
  readonly maxRate2: Float64Array;

  /** Products of duration and the corresponding linear or angular speed bound. */
  readonly area: Float64Array;

  /** Only the queried subtrees, with separate bounds for each reduction. */
  readonly ranges: Map<Float64Array, {
    sum?: Map<number, number>;
    maximum?: Map<number, number>;
  }>;

  /** Precomputed per-stretch attitude turning rate bound (for `width === 4`, else `null`). */
  readonly attRate1: Float64Array | null;

  /** Precomputed per-stretch attitude 2nd-derivative bound (for `width === 4`, else `null`). */
  readonly attRate2: Float64Array | null;
}
