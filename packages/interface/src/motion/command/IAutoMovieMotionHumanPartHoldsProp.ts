import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";

/**
 * Perform one operation when a hand holds a prop as the action is entered, and
 * another when it does not.
 *
 * The compiler reads the hand as the action is entered, as for `freeHand`. The
 * operation that does not apply is left out without a refusal.
 *
 * @example
 *   // Keep the rifle in both hands, or take the fore end with the support hand.
 *   const support = {
 *     type: "holdsProp",
 *     side: "left",
 *     prop: "rifle",
 *     operation: { type: "custodyCarry", props: carry },
 *     otherwise: { type: "gripOn", props: grip },
 *   };
 */
export interface IAutoMovieMotionHumanPartHoldsProp<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "holdsProp";

  /** The hand that is read. */
  readonly side: AutoMovieHumanSide;

  /** The subject of the prop. */
  readonly prop: string;

  /** What is done when the hand holds the prop. */
  readonly operation: IAutoMovieMotionHumanOperand<Instant>;

  /** What is done when it does not; nothing when absent. */
  readonly otherwise?: IAutoMovieMotionHumanOperand<Instant>;
}
