import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createStilt } from "./createStilt";

import { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

export function createStiltArchetype(
  params: AutoMovieArchetypeStilt.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  return createStilt(params, seed);
}
