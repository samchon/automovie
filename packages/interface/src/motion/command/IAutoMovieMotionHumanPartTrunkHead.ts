import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/**
 * Place the head on the selected contact.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTrunkHead<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkHead";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.IHead<Instant>, "phases">;
}
