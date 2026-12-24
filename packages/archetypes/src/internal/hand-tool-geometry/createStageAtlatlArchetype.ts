import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import { ATLATL_SPUR } from "./ATLATL_SPUR";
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
  const { build: _build, colors: _colors, ...sizes } = params;
  return declareStageAtlatl(
    params,
    drawLongImplement("atlatl", { ...ATLATL_SPUR, ...sizes }, seed),
  );
}
