/**
 * One curve of cubic pieces.
 *
 * Piece `i` covers `[times[i], times[i + 1])`. With `u` the seconds since
 * `times[i]`, component `c` is `k0 + k1 u + k2 u^2 + k3 u^3`, where `kj` is
 * `coefficients[4 * (width * i + c) + j]`. A reader of the left side at
 * `times[i]` uses piece `i - 1`. Outside its times a curve keeps the value and
 * the zero rate of the nearest end.
 */
export interface IAutoMovieStagedCurve {
  /**
   * What the components mean.
   *
   * - `scalar`: one number.
   * - `place`: x, y, z in metres.
   * - `attitude`: x, y, z, w of a quaternion, to be brought to unit length after
   *   evaluation. Consecutive pieces stay on one side, so it never flips.
   */
  readonly kind: "scalar" | "place" | "attitude";

  /** Number of components: 1, 3 or 4. */
  readonly width: 1 | 3 | 4;

  /**
   * Seconds, strictly rising, one more than there are pieces. There is at least
   * one piece, and in a motion without length it reaches beyond the end. Several
   * curves may share one array.
   */
  readonly times: Float64Array;

  /** Four coefficients for each component of each piece. */
  readonly coefficients: Float64Array;

  /**
   * Components held with zero rate from the right side of the final end,
   * before adding any final repeat rise. Absent, the last piece supplies them.
   */
  readonly terminal?: Float64Array;

  /** How the pieces come again after their last second. Absent, they do not. */
  readonly repeats?: IAutoMovieStagedCurve.IRepeat;
}
export namespace IAutoMovieStagedCurve {
  /** Passes of a curve that follow each other without a gap. */
  export interface IRepeat {
    /**
     * Number of passes with the first one.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly count: number;

    /** What each component gains from one pass to the next. */
    readonly rise: Float64Array;
  }
}
