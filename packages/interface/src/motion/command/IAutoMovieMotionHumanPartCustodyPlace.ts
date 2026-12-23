import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Place a held object on its declared support.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCustodyPlace<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "custodyPlace";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IPlace<Instant>, "phases">;
}
