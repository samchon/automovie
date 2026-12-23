import type { IAutoMovieExpressionRecipe } from "./IAutoMovieExpressionRecipe";

/**
 * Another recipe an expression recipe builds on.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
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
