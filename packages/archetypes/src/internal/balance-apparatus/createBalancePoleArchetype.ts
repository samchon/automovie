import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createBalancePole } from "./createBalancePole";

import { AutoMovieArchetypeBalancePole } from "../../gym/AutoMovieArchetypeBalancePole";

export function createBalancePoleArchetype(
  params: AutoMovieArchetypeBalancePole.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  return createBalancePole(params, seed);
}
