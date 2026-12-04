import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { cookingPot } from "./VesselConstruction";

import { AutoMovieArchetypeCookingPot } from "../../props/AutoMovieArchetypeCookingPot";

export function createCookingPotArchetype(
  params: AutoMovieArchetypeCookingPot.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
> {
  return cookingPot(params.kind, params, seed);
}
