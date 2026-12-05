import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { vaseVesselConstruction } from "./vaseVesselConstruction";

import { AutoMovieArchetypeVase } from "../../props/AutoMovieArchetypeVase";

/** Build an open glass vase with its bottom at model Y zero. */
export function createVaseArchetype(
  params: AutoMovieArchetypeVase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVase.Affordance,
  AutoMovieArchetypeVase.Dimension
> {
  return vaseVesselConstruction(params, seed);
}
