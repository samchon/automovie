import type {
  AutoMovieFacialControlChannel,
  IAutoMovieExpressionRecipe,
} from "@automovie/interface";

/**
 * A whole face written channel by channel, over the resting face.
 *
 * @param name What the face shows, for its findings.
 * @param channels The weight of each channel in `[0, 1]`; a channel left out is
 *   at rest.
 * @returns The recipe.
 */
export function facialRecipe(
  name: string,
  channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>,
): IAutoMovieExpressionRecipe {
  return { name, bases: [], channels };
}
