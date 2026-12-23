/**
 * Moments at decided distances from each other, and times that meet every bound.
 *
 * Moment `i` stands at `times[set[i]] + shift[i]`. A set carries the number of its
 * first moment, so the begin of the staging is always in set 0.
 */
export interface IMomentState {
  /** Set of each moment. */
  readonly set: Int32Array;

  /** Seconds of each moment after the first moment of its set. */
  readonly shift: Float64Array;

  /** Second of each set, in the place of its number. */
  readonly times: Float64Array;
}
