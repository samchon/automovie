import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { declareStageTrailHandspike } from "./declareStageTrailHandspike";
import { drawLongImplement } from "./drawLongImplement";

/** Draw and compile a field carriage's trail handspike. */
export function createStageTrailHandspikeArchetype(
  params: AutoMovieArchetypeStageTrailHandspike.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  AutoMovieArchetypeStageTrailHandspike.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("trailHandspike", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageTrailHandspike(dimensions.value, params.id),
  );
}
