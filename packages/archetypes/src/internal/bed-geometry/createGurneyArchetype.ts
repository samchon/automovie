import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { gurney } from "./BedConstruction";

import { AutoMovieArchetypeGurney } from "../../furniture/AutoMovieArchetypeGurney";

/** Build a stretcher with four casters, a litter and a mattress. */
export function createGurneyArchetype(
  params: AutoMovieArchetypeGurney.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGurney.Affordance,
  AutoMovieArchetypeGurney.Dimension
> {
  return gurney(params, seed);
}
