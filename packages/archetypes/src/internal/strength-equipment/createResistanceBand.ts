import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { createLoopBand } from "./createLoopBand";
import { createTubeBand } from "./createTubeBand";

/** Declare a resistance band of either kind. */
export function createResistanceBand(
  params: AutoMovieArchetypeResistanceBand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeResistanceBand.Affordance,
  AutoMovieArchetypeResistanceBand.Dimension
> {
  return "handleLength" in params
    ? createTubeBand(params, seed)
    : createLoopBand(params, seed);
}
