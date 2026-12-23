import type { AutoMovieExpressionPreset } from "./AutoMovieExpressionPreset";

/**
 * A preset an expression recipe builds on.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieExpressionRecipePreset {
  /** The variant's tag. */
  readonly type: "preset";

  /** The preset, read as the channels it stands for. */
  readonly preset: AutoMovieExpressionPreset;

  /**
   * The factor of its channels.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly weight: number;
}
