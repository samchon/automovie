/** Moments that are one cut, in order of time. */
export interface IMomentGroups {
  /** Number of the group of each moment, -1 for a moment that never comes or lies behind the end. */
  readonly of: Int32Array;

  /** The smallest number of a moment in each group. */
  readonly names: readonly number[];

  /** The second of each group. */
  readonly seconds: readonly number[];
}
