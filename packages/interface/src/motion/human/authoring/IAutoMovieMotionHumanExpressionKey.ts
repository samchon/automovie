import type { IAutoMovieExpressionRecipe } from "../../../expression/IAutoMovieExpressionRecipe";

/**
 * An expression at an instant.
 *
 * @template Instant The instants the enclosing action names.
 */
export interface IAutoMovieMotionHumanExpressionKey<
  Instant extends string = string,
> {
  /** The instant the face stands at the expression. */
  readonly time: Instant;

  /** The expression. */
  readonly target: IAutoMovieExpressionRecipe;

  /**
   * How much of it shows.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly weight: number;
}
