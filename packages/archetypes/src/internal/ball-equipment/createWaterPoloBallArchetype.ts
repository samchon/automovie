import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { WATER_POLO_BALL_BANDS } from "./WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_UNITS } from "./WATER_POLO_BALL_UNITS";
import { declareWaterPoloBall } from "./declareWaterPoloBall";

/** Declare a water polo ball of the senior men's regulation size. */
export function createWaterPoloBallArchetype(
  params: AutoMovieArchetypeWaterPoloBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  return declareWaterPoloBall({
    family: "waterPoloBall",
    units: WATER_POLO_BALL_UNITS,
    seed,
    fixed: params,
    bands: WATER_POLO_BALL_BANDS,
  }, params);
}
