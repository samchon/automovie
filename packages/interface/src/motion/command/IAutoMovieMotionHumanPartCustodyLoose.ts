import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Release a held prop at the requested speed.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyLoose<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "custodyLoose";

  /** Live inputs read when this operation is reached. */
  readonly props: IAutoMovieMotionHumanCustody.ILooseProps<Instant>;
}
