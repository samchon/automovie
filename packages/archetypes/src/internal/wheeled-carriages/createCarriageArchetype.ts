import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartCarriage } from "./buildCartCarriage";

import { buildCartConstruction } from "./buildCartConstruction";

import type { AutoMovieArchetypeCarriage } from "../../vehicles/AutoMovieArchetypeCarriage";

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: AutoMovieArchetypeCarriage.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCarriage.Dimension
> {
  return buildCartConstruction("carriage", params, seed, buildCartCarriage);
}
