import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { bunkBedConstruction } from "./bunkBedConstruction";

import type { AutoMovieArchetypeBunkBed } from "../../furniture/AutoMovieArchetypeBunkBed";

/** Build a bunk bed with two 0.90 by 2.00 metre mattresses. */
export function createBunkBedArchetype(
  params: AutoMovieArchetypeBunkBed.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBunkBed.Affordance,
  AutoMovieArchetypeBunkBed.Dimension
> {
  return bunkBedConstruction(params, seed);
}
