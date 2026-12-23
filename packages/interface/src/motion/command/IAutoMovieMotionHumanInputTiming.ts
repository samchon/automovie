/**
 * A clock declared by the occurrence.
 *
 * Use it when the parameters decide how many phases the action has, such as
 * one per repetition or per waypoint. Parts bound as operands name the
 * instants of the bound declaration.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanInputTiming {
  /** Time the declaration in the binding's `timing` before the base or any part. */
  readonly type: "input";
}
