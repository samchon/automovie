/**
 * A clock declared by the occurrence.
 *
 * Use it when the parameters decide how many phases the action has, such as
 * one per repetition or per waypoint. Parts bound as operands name the
 * instants of the bound declaration.
 */
export interface IAutoMovieMotionHumanInputTiming {
  /** Time the declaration in the binding's `timing` before the base or any part. */
  readonly type: "input";
}
