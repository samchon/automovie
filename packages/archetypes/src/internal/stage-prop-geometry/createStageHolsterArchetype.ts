import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageHolster } from "../../models/weapons/AutoMovieArchetypeStageHolster";
import { declareHolster } from "../costume-fittings/declareHolster";
import { drawHolster } from "../costume-fittings/drawHolster";

/** Declare a belt holster at one of the maker's ride heights. */
export function createStageHolsterArchetype(
  params: AutoMovieArchetypeStageHolster.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageHolster.Affordance,
  AutoMovieArchetypeStageHolster.Dimension
> {
  return declareHolster(drawHolster("holster", params, seed), params);
}
