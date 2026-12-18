import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";
import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/**
 * Perform an operation with the side a rule picks.
 *
 * State the operation once for each side. The compiler reads the rule as the
 * action is entered and prepares the picked side only. Parts that share one rule
 * object take the same side.
 */
export interface IAutoMovieMotionHumanPartSided<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "sided";

  /** What decides the acting side. */
  readonly by: IAutoMovieMotionHumanSideRule;

  /** The operation when the left side acts. */
  readonly left: IAutoMovieMotionHumanOperand<Instant>;

  /** The operation when the right side acts. */
  readonly right: IAutoMovieMotionHumanOperand<Instant>;
}
