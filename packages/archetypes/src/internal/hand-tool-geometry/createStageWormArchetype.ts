import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageWorm } from "./declareStageWorm";
import { drawLongImplement } from "./drawLongImplement";

/** Declare a field gun's worm. */
export function createStageWormArchetype(
  params: AutoMovieArchetypeStageWorm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWorm.Affordance,
  LongImplementDrawDimension
> {
  const { build: _build, colors: _colors, ...sizes } = params;
  return declareStageWorm(params, drawLongImplement("worm", sizes, seed));
}
