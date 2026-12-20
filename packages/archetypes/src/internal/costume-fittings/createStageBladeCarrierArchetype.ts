import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { declareBladeCarrier } from "./declareBladeCarrier";
import { drawHolster } from "./drawHolster";

/** Declare a scabbard or a sheath made to one blade. */
export function createStageBladeCarrierArchetype(
  params: AutoMovieArchetypeStageBladeCarrier.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeCarrier.Affordance,
  AutoMovieArchetypeStageBladeCarrier.Dimension
> {
  return declareBladeCarrier(
    params.kind,
    drawHolster(params.kind, params, seed),
    params,
  );
}
