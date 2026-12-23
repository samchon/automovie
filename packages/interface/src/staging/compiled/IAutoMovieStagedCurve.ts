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

  /** Seconds, strictly rising, one more than there are pieces. */
  readonly times: Float64Array;

  /** Four coefficients for each component of each piece. */
  readonly coefficients: Float64Array;
}
