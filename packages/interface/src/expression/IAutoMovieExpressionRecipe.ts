import type { AutoMovieFacialControlChannel } from "./AutoMovieFacialControlChannel";
import type { IAutoMovieExpressionRecipePreset } from "./IAutoMovieExpressionRecipePreset";
import type { IAutoMovieExpressionRecipeUse } from "./IAutoMovieExpressionRecipeUse";
import type { IAutoMovieFacialAsymmetry } from "./IAutoMovieFacialAsymmetry";

/**
 * A facial expression written as a sum: the expressions it builds on, and the
 * channels it adds to them or takes from them.
 *
 * It flattens to one weight per channel. The bases add, each at its own
 * weight, then `channels` adds its signed offsets, then `asymmetry` scales the
 * two sides, and every channel stops at 0 and at 1. A recipe that reaches itself
 * through its bases is a finding that names the recipes of the cycle.
 *
 * @example
 *   A smile that rises on the left alone.
 *   ```ts
 *   const smirk: IAutoMovieExpressionRecipe = {
 *     name: "smirk",
 *     bases: [{ type: "preset", preset: "happy", weight: 0.5 }],
 *     channels: { mouthPressRight: 0.2 },
 *     asymmetry: { left: 0, right: -1 },
 *   };
 *   ```
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieExpressionRecipe {
  /** What it shows, for its findings. */
  readonly name: string;

  /** The expressions it builds on; an empty list builds from the resting face. */
  readonly bases: readonly (
    | IAutoMovieExpressionRecipePreset
    | IAutoMovieExpressionRecipeUse
  )[];

  /**
   * Signed offsets in `[-1, 1]` added to the bases' weights, by channel. A
   * channel left out keeps the weight its bases give it.
   */
  readonly channels: Readonly<
    Partial<Record<AutoMovieFacialControlChannel, number>>
  >;

  /** Absent: both sides alike, as the bases and channels give them. */
  readonly asymmetry?: IAutoMovieFacialAsymmetry;
}
