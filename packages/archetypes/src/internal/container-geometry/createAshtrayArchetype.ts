import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ashtray } from "./VesselConstruction";

import { AutoMovieArchetypeAshtray } from "../../props/AutoMovieArchetypeAshtray";

/** Build an open glass ashtray resting at model Y zero. */
export function createAshtrayArchetype(
  params: AutoMovieArchetypeAshtray.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAshtray.Affordance,
  AutoMovieArchetypeAshtray.Dimension
> {
  return ashtray(params, seed);
}
