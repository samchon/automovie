import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartWagon } from "./buildCartWagon";

import type { AutoMovieArchetypeWagon } from "../../vehicles/AutoMovieArchetypeWagon";

/** Four-wheeled wagon. */
export function createWagonArchetype(
  params: AutoMovieArchetypeWagon.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeWagon.Dimension
> {
  return buildCartConstruction("wagon", params, seed, buildCartWagon);
}
