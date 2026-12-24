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
}
