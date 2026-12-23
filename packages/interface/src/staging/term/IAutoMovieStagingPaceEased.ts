/**
 * The least change of acceleration over the whole interval, from the state that
 * is there to rest or to a stated speed at the end.
 *
 * The acceleration is 0 at the end, and at the begin it is the one that is there.
 * From rest to rest the share of the way is `10 u^3 - 15 u^4 + 6 u^5` at the share
 * `u` of the time, so the greatest speed is 1.875 times the mean one.
 */
export interface IAutoMovieStagingPaceEased {
  /** The variant. */
  readonly type: "eased";
}
