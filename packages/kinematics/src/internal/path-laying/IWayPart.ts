/** A stretch of a curve: its knots and four coefficients for each component of each piece. */
export interface IWayPart {
  /** The requested fitting tolerance cannot be established on this clock. */
  readonly unresolved?: true;
  /** An extreme clock required quadratic pieces with continuous rate but possibly different bends. */
  readonly splitBend?: true;
  readonly times: readonly number[];
  readonly coefficients: readonly number[];
  /** Held components after the last piece at a final cut. */
  readonly terminal?: Float64Array;
}
