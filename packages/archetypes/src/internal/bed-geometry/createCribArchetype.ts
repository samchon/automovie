import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { crib } from "./BedConstruction";

import { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";

export function createCribArchetype(
  params: AutoMovieArchetypeCrib.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeCrib.Dimension
> {
  return crib(params, seed);
}
