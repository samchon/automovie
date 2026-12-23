/**
 * A wish that nobody stated.
 *
 * - `duration`: nobody wanted a duration, so the movement takes the least time that
 *   its limits allow.
 * - `costs`: nobody stated how dearly what moved leaves its base, or the rig states no
 *   comfort for what no base states, so all turns cost the same.
 * - `pose`: its body has no base at that time, so what the wishes leave open takes
 *   the easiest values. Such a pose is possible, and nothing says that it is the one
 *   that such a body takes. A base states it.
 */
export interface IAutoMovieStagingAssumedOpen {
  /** The variant. */
  readonly type: "duration" | "costs" | "pose";
}
