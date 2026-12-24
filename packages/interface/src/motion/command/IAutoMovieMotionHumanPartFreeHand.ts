import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * Perform an operation only with a hand that is free.
 *
 * The compiler reads the hand as the action is entered. A hand that holds
 * something then keeps its grip and its arm, and the operation is left out
 * without a refusal.
 *
 * @example
 *   // Cover the face, but never with the sword.
 *   const cover = {
 *     type: "freeHand",
 *     side: "right",
 *     operation: { type: "reachArm", props: guard },
 *   };
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFreeHand<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "freeHand";

  /** The hand that must hold nothing. */
  readonly side: AutoMovieHumanSide;

  /** What the hand does when it is free. */
  readonly operation: IAutoMovieMotionHumanOperand<Instant>;
}
