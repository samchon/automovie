import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * Perform an operation with the hand that a goal strains less.
 *
 * Where neither hand reaches, the hand with the larger remaining reach acts.
 * An exact tie goes to the hand on the target's side of the body, and to the
 * dominant hand on the midline. Parts that share one `choice` object take the
 * same hand.
 */
export interface IAutoMovieMotionHumanPartEitherHand<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "eitherHand";

  /** The goal the two hands are compared on. */
  readonly choice: IAutoMovieMotionHumanReach.ISide<Instant>;

  /** The operation when the left hand acts. */
  readonly left: IAutoMovieMotionHumanOperand<Instant>;

  /** The operation when the right hand acts. */
  readonly right: IAutoMovieMotionHumanOperand<Instant>;
}
