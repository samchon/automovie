import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { vase } from "./VesselConstruction";

import { AutoMovieArchetypeVase } from "../../props/AutoMovieArchetypeVase";

/** Build an open glass vase with its bottom at model Y zero. */
export function createVaseArchetype(
  params: AutoMovieArchetypeVase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVase.Affordance,
  AutoMovieArchetypeVase.Dimension
> {
  return vase(params, seed);
}
