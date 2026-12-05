import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { cookingPotVesselConstruction } from "./cookingPotVesselConstruction";

import { AutoMovieArchetypeCookingPot } from "../../props/AutoMovieArchetypeCookingPot";

/** Build a floor-supported steel cooking vessel with an open top. */
export function createCookingPotArchetype(
  params: AutoMovieArchetypeCookingPot.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
> {
  return cookingPotVesselConstruction(params.kind, params, seed);
}
