/**
 * One movement among several that are added: a scalar curve of cubic pieces with the
 * size that each component takes of it.
 *
 * Before its first second it keeps its first value, behind the last one its last.
 */
export interface ICurveTerm {
  /** Seconds of its knots. */
  readonly times: Float64Array;

  /** Four coefficients for each piece. */
  readonly coefficients: Float64Array;

  /** One factor for each component. */
  readonly sizes: Float64Array;
}
