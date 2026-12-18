import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageWorm } from "../../props/equipment/AutoMovieArchetypeStageWorm";
import { declareStageWorm } from "./declareStageWorm";
import { drawLongImplement } from "./drawLongImplement";

/** Draw and compile a field gun's worm. */
export function createStageWormArchetype(
  params: AutoMovieArchetypeStageWorm.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageWorm.Affordance,
  AutoMovieArchetypeStageWorm.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("worm", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageWorm(dimensions.value, params.id),
  );
}
