import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createStilt } from "./createStilt";

import { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

/**
 * A walking stilt: a foot platform strapped under the foot on an upright pole
 * that ends in a rubber tip.
 */
export function createStiltArchetype(
  params: AutoMovieArchetypeStilt.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  return createStilt(params, seed);
}
