import type { IAutoMovieExpressionRecipe } from "../../../expression/IAutoMovieExpressionRecipe";
import type { IAutoMovieMotionHumanEnvelope } from "./IAutoMovieMotionHumanEnvelope";

/**
 * One facial expression that comes, holds and goes.
 *
 * @template Instant The instants the enclosing action names.
 */
export interface IAutoMovieMotionHumanExpressionEnvelope<
  Instant extends string = string,
> extends IAutoMovieMotionHumanEnvelope<Instant> {
  /** The variant's tag. */
  readonly type: "envelope";

  /** The expression at its fullest. */
  readonly target: IAutoMovieExpressionRecipe;
}
