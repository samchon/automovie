/**
 * Projection of the clock when the base refuses but supplies a playable prefix.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanBaseFailure {
  /**
   * Keep all planned events, only the events through the admitted end
   * (inclusive), or none. The base's own events are independent.
   */
  readonly events: "all" | "throughEnd" | "none";

  /** Keep the original variation uses. Omission discards them. */
  readonly uses?: true;

  /** Publish only the playable base, without the action's declared or bound policy. */
  readonly policy?: "omit";
}
