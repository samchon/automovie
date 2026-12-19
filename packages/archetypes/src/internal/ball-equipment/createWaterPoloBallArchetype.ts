import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { WATER_POLO_BALL_BANDS } from "./WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_UNITS } from "./WATER_POLO_BALL_UNITS";
import { declareWaterPoloBall } from "./declareWaterPoloBall";

/** Draw and compile a water polo ball of the senior men's regulation size. */
export function createWaterPoloBallArchetype(
  params: AutoMovieArchetypeWaterPoloBall.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "waterPoloBall",
    units: WATER_POLO_BALL_UNITS,
    seed,
    fixed: params,
    bands: WATER_POLO_BALL_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWaterPoloBall(dimensions.value, params.id),
  );
}
