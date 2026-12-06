import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartChariot } from "./buildCartChariot";

import { buildCartConstruction } from "./buildCartConstruction";

import type { AutoMovieArchetypeChariot } from "../../vehicles/AutoMovieArchetypeChariot";

/** Two-wheeled standing chariot. */
export function createChariotArchetype(
  params: AutoMovieArchetypeChariot.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  return buildCartConstruction("chariot", params, seed, buildCartChariot);
}
