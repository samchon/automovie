import type {
  AutoMovieFacialControlChannel,
  IAutoMovieExpressionRecipe,
} from "@automovie/interface";

import { EXPRESSION_PRESET_CHANNELS } from "./EXPRESSION_PRESET_CHANNELS";
import type { IFlattenedExpression } from "./IFlattenedExpression";
import { scaleFacialSides } from "./scaleFacialSides";

/**
 * Flatten a recipe to one weight per channel: the weighted bases, the signed
 * offsets, then the two sides, stopping at 0 and at 1.
 */
export function flattenExpressionRecipe(
  recipe: IAutoMovieExpressionRecipe,
): IFlattenedExpression {
  return flatten(recipe, []);
}

function flatten(
  recipe: IAutoMovieExpressionRecipe,
  path: readonly IAutoMovieExpressionRecipe[],
): IFlattenedExpression {
  const seen: number = path.indexOf(recipe);
  if (seen !== -1)
    return {
      weights: new Map(),
      cycle: [...path.slice(seen), recipe].map((item): string => item.name),
    };
  const inside: readonly IAutoMovieExpressionRecipe[] = [...path, recipe];
  const weights: Map<AutoMovieFacialControlChannel, number> = new Map();
  function add(channel: AutoMovieFacialControlChannel, weight: number): void {
    weights.set(channel, (weights.get(channel) ?? 0) + weight);
  }
  for (const base of recipe.bases) {
    if (base.type === "preset") {
      for (
        const [channel, factor] of
        EXPRESSION_PRESET_CHANNELS[base.preset] ??
        []
      )
        add(channel, factor * base.weight);
      continue;
    }
    const nested: IFlattenedExpression = flatten(base.recipe, inside);
    if (nested.cycle) return nested;
    for (const [channel, weight] of nested.weights)
      add(channel, weight * base.weight);
  }
  for (const [channel, offset] of Object.entries(recipe.channels) as [
    AutoMovieFacialControlChannel,
    number | undefined,
  ][])
    if (offset !== undefined) add(channel, offset);
  return { weights: scaleFacialSides(weights, recipe.asymmetry), cycle: null };
}
