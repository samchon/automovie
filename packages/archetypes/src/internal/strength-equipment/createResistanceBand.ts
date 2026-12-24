import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { createLoopBand } from "./createLoopBand";
import { createTubeBand } from "./createTubeBand";

/** Declare a resistance band: one with handles is a tube, one without a closed loop. */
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
