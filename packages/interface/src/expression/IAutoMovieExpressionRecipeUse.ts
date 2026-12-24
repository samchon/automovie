import type { IAutoMovieExpressionRecipe } from "./IAutoMovieExpressionRecipe";

/**
 * Another recipe an expression recipe builds on.
 */
export interface IAutoMovieExpressionRecipeUse {
  /** The variant's tag. */
  readonly type: "recipe";

  /** The recipe, flattened before it is added. */
  readonly recipe: IAutoMovieExpressionRecipe;

  /**
   * The factor of its channels.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly weight: number;
}
