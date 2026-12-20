import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageQuiver } from "../../models/weapons/AutoMovieArchetypeStageQuiver";
import { declareQuiver } from "../costume-fittings/declareQuiver";
import { drawHolster } from "../costume-fittings/drawHolster";

/** Declare a quiver. */
export function createStageQuiverArchetype(
  params: AutoMovieArchetypeStageQuiver.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageQuiver.Affordance,
  AutoMovieArchetypeStageQuiver.Dimension
> {
  return declareQuiver(drawHolster("quiver", params, seed), params);
}
