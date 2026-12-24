/**
 * A wish that nobody stated.
 *
 * - `duration`: nobody wanted a duration, so the movement takes the least time that
 *   its limits allow.
 * - `costs`: no base states the pose of its body and the rig states no comfort, so all
 *   turns cost the same.
 * - `rest`: a base ends while a coordinate still moves and the rig states no limit of its
 *   acceleration, so it comes to rest in the time of the last piece of its movement.
 * - `growth`: no coordinate that a correction may move has both a range and a limit of
 *   its speed or acceleration, so the correction grows and fades over all the time
 *   between the targets beside it.
 * - `pose`: its body has no base at that time, so what the wishes leave open takes
 *   the easiest values. Such a pose is possible, and nothing says that it is the one
 *   that such a body takes. A base states it.
 */
export interface IAutoMovieStagingAssumedOpen {
  /** The variant. */
  readonly type: "duration" | "costs" | "rest" | "growth" | "pose";
}
