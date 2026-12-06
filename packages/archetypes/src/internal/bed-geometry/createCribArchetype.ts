import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { cribBedConstruction } from "./cribBedConstruction";

import type { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";

/** Build a crib with an enclosed mattress, posts and side and end slats. */
export function createCribArchetype(
  params: AutoMovieArchetypeCrib.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeCrib.Dimension
> {
  return cribBedConstruction(params, seed);
}
