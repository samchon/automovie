import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * Perform one operation when exactly one foot bears as the action is entered,
 * and another when both feet bear or neither does.
 *
 * The operation that does not apply is left out without a refusal. Time it with
 * the phase length of the same tag, `IAutoMovieMotionHumanPhasesOneFooted`.
 *
 * @example
 *   // Put the raised foot down first when the action before left it up.
 *   const recover: IAutoMovieMotionHumanPartOneFooted = {
 *     type: "oneFooted",
 *     match: { type: "footPlant", props: plant },
 *   };
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartOneFooted<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "oneFooted";

  /** What is done when exactly one foot bears. */
  readonly match: IAutoMovieMotionHumanOperand<Instant>;

  /** What is done otherwise; nothing when absent. */
  readonly otherwise?: IAutoMovieMotionHumanOperand<Instant>;
}
