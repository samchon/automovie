import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageTrailHandspike } from "./declareStageTrailHandspike";
import { drawLongImplement } from "./drawLongImplement";

/** Declare a field carriage's trail handspike. */
export function createStageTrailHandspikeArchetype(
  params: AutoMovieArchetypeStageTrailHandspike.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  LongImplementDrawDimension
> {
  const { build: _build, colors: _colors, ...sizes } = params;
  return declareStageTrailHandspike(
    params,
    drawLongImplement("trailHandspike", sizes, seed),
  );
}
