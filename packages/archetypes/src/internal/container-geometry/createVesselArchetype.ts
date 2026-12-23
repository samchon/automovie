import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { createCookingPotArchetype } from "./createCookingPotArchetype";
import { createDishArchetype } from "./createDishArchetype";
import { createVaseArchetype } from "./createVaseArchetype";

/** A saved bowl, ashtray, cooking pot or vase. */
export function createVesselArchetype(
  params: AutoMovieArchetypeVessel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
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
      return createDishArchetype(params.kind, params, seed);
    case "bowl":
      return createDishArchetype(params.kind, params, seed);
  }
}
