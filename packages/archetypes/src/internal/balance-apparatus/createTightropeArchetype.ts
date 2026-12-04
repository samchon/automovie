import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createTightrope } from "./createTightrope";

import { AutoMovieArchetypeTightrope } from "../../gym/AutoMovieArchetypeTightrope";

export function createTightropeArchetype(
  params: AutoMovieArchetypeTightrope.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  return createTightrope(params, seed);
}
