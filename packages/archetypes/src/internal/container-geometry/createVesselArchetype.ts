import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { createCookingPotArchetype } from "./createCookingPotArchetype";
import { createDishArchetype } from "./createDishArchetype";
import { createVaseArchetype } from "./createVaseArchetype";

/** A saved bowl, ashtray, cooking pot or vase. */
export function createVesselArchetype(
  params: AutoMovieArchetypeVessel.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVessel.Affordance,
  AutoMovieArchetypeVessel.Dimension
> {
  switch (params.kind) {
    case "saucepan":
    case "stockpot":
      return createCookingPotArchetype(params, seed);
    case "vase":
      return createVaseArchetype(params, seed);
    case "ashtray":
    case "bowl":
    default:
      return createDishArchetype(params.kind, params, seed);
  }
}
