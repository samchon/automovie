import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageAtlatl } from "../../props/equipment/AutoMovieArchetypeStageAtlatl";
import { declareStageAtlatl } from "./declareStageAtlatl";
import { drawLongImplement } from "./drawLongImplement";

/** Draw and compile an atlatl. */
export function createStageAtlatlArchetype(
  params: AutoMovieArchetypeStageAtlatl.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageAtlatl.Affordance,
  AutoMovieArchetypeStageAtlatl.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("atlatl", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageAtlatl(dimensions.value, params.id),
  );
}
