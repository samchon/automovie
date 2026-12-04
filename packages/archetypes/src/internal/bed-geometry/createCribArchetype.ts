import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { crib } from "./BedConstruction";

import { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";

/** Build a crib with an enclosed mattress, posts and side and end slats. */
export function createCribArchetype(
  params: AutoMovieArchetypeCrib.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeCrib.Dimension
> {
  return crib(params, seed);
}
