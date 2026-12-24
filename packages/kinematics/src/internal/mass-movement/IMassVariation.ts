/** What one part of a mass cannot exceed over an interval. */
export interface IMassVariation {
  /** Greatest length of the first to the fourth rate of its centre. */
  readonly place: Float64Array;

  /** Greatest length of the first to the fourth rate of each of its axes. */
  readonly axes: Float64Array;
}
