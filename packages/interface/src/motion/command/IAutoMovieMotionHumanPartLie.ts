/**
 * Preserve the entered lying posture for the duration of the enclosing clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLie {
  /** The lying base needs only the entry context and the shared clock. */
  readonly type: "lie";
}
