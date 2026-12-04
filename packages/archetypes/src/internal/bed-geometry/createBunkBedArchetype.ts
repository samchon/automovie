import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { bunk } from "./BedConstruction";

import { AutoMovieArchetypeBunkBed } from "../../furniture/AutoMovieArchetypeBunkBed";

export function createBunkBedArchetype(
  params: AutoMovieArchetypeBunkBed.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBunkBed.Affordance,
  AutoMovieArchetypeBunkBed.Dimension
> {
  return bunk(params, seed);
}
