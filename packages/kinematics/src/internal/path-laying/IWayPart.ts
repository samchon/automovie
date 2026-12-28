/** A stretch of a curve: its knots and four coefficients for each component of each piece. */
export interface IWayPart {
  /** An extreme clock required quadratic pieces with continuous rate but possibly different bends. */
  readonly splitBend?: true;
  readonly times: readonly number[];
  readonly coefficients: readonly number[];
}
