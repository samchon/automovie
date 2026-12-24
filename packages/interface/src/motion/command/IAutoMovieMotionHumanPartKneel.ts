/**
 * Keep the admitted kneeling stance on this clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartKneel {
  /** Native operation selected by the declaration. */
  readonly type: "kneel";

  /** Nothing: the entry decides the stance. */
  readonly props: Readonly<Record<string, never>>;
}
