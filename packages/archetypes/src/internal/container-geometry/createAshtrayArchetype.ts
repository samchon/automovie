import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ashtray } from "./VesselConstruction";

import { AutoMovieArchetypeAshtray } from "../../props/AutoMovieArchetypeAshtray";

export function createAshtrayArchetype(
  params: AutoMovieArchetypeAshtray.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAshtray.Affordance,
  AutoMovieArchetypeAshtray.Dimension
> {
  return ashtray(params, seed);
}
