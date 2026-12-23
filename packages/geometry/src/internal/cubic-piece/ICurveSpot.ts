/** Where a second lies on a curve of cubic pieces. */
export interface ICurveSpot {
  /** Number of the piece in its pass. */
  readonly piece: number;

  /** Number of the pass, 0 for a curve that does not come again. */
  readonly pass: number;

  /** Seconds since the begin of the piece. */
  readonly seconds: number;

  /**
   * Whether the second lies outside the curve as seen from the asked side. The value
   * is then that of the nearest end and every rate is 0.
   */
  readonly outside: boolean;
}
