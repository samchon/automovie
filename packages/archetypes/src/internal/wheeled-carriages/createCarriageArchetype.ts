import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartCarriage } from "./buildCartCarriage";

import { buildCartConstruction } from "./buildCartConstruction";

import { AutoMovieArchetypeCarriage } from "../../vehicles/AutoMovieArchetypeCarriage";

export function createCarriageArchetype(
  params: AutoMovieArchetypeCarriage.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCarriage.Dimension
> {
  return buildCartConstruction("carriage", params, seed, buildCartCarriage);
}
