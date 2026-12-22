import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { declareFloorWater } from "./declareFloorWater";
import { declareWetFloorSign } from "./declareWetFloorSign";

/** Water on the floor, or the sign that warns of it. */
export function createFloorHazardPatchArchetype(
  params: AutoMovieArchetypeFloorHazardPatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorHazardPatch.Affordance,
  AutoMovieArchetypeFloorHazardPatch.Dimension
> {
  return params.kind === "wetFloorSign"
    ? declareWetFloorSign(params, seed)
    : declareFloorWater(params, seed);
}
