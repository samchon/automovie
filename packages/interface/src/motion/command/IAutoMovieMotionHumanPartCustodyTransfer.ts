import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Give a prop another holder at one instant. No body moves for it.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyTransfer<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyTransfer";

  /** The prop, its new holder and the instant. */
  readonly props: IAutoMovieMotionHumanCustody.ITransfer<Instant>;
}
