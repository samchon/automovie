/** A stretch of a curve: its knots and four coefficients for each component of each piece. */
export interface IWayPart {
  readonly times: readonly number[];
  readonly coefficients: readonly number[];
}
