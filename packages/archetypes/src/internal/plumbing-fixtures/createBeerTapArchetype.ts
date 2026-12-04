import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createBeerTap } from "./createBeerTap";

import { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";

export function createBeerTapArchetype(
  params: AutoMovieArchetypeBeerTap.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBeerTap.Affordance,
  AutoMovieArchetypeBeerTap.Dimension
> {
  return createBeerTap(params, seed);
}
