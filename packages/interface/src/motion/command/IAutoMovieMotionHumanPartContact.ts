import type { IAutoMovieMotionHumanPreparedContact } from "../human/performance/IAutoMovieMotionHumanPreparedContact";

/**
 * Publish a body contact only after any required motion succeeds.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartContact<
  Instant extends string = string,
> {
  /**
   * Resolve ordered instants to shares of a positive finite action duration.
   * Equal instants define a point contact. Distinct instants must remain
   * distinct after division, including at the opening boundary.
   */
  readonly type: "contact";

  /** Read the support after evaluating both clock bounds. */
  readonly props: Pick<IAutoMovieMotionHumanPreparedContact, "part" | "kind" | "support"> &
    Record<"start" | "end", Instant>;
}
