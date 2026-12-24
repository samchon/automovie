import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageAtlatl } from "./declareStageAtlatl";
import { drawLongImplement } from "./drawLongImplement";

/** Declare an atlatl. */
export function createStageAtlatlArchetype(
  params: AutoMovieArchetypeStageAtlatl.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageAtlatl.Affordance,
  LongImplementDrawDimension
> {
  return declareStageAtlatl(params, drawLongImplement("atlatl", params, seed));
}
