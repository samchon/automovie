/**
 * A reference to a complete part outcome, including any findings.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSlot {
  /** Where the outcome comes from. */
  readonly type: "slot";

  /** "base" or an earlier named outcome in this composition. */
  readonly slot: string;

  /**
   * Require all listed outcomes to succeed before publishing this reference.
   * A suppressed reference has no events, findings or dependent value.
   */
  readonly requires?: readonly string[];

  /** Omit a successful reference's events only from this publication. */
  readonly events?: "omit";
}
