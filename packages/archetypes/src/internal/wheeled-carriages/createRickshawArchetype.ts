import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartRickshaw } from "./buildCartRickshaw";

import type { AutoMovieArchetypeRickshaw } from "../../vehicles/AutoMovieArchetypeRickshaw";

/** Pedestrian-drawn rickshaw. */
export function createRickshawArchetype(
  params: AutoMovieArchetypeRickshaw.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRickshaw.Affordance,
  AutoMovieArchetypeRickshaw.Dimension
> {
  return buildCartConstruction("rickshaw", params, seed, buildCartRickshaw);
}
