import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartChariot } from "./buildCartChariot";

import { buildCartConstruction } from "./buildCartConstruction";

import { AutoMovieArchetypeChariot } from "../../vehicles/AutoMovieArchetypeChariot";

export function createChariotArchetype(
  params: AutoMovieArchetypeChariot.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  return buildCartConstruction("chariot", params, seed, buildCartChariot);
}
