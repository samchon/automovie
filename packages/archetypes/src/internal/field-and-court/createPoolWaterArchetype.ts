import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";
import { POOL_WATER_BANDS } from "./POOL_WATER_BANDS";
import { POOL_WATER_UNITS } from "./POOL_WATER_UNITS";
import { declarePoolWater } from "./declarePoolWater";

/** Draw and compile a rectangular pool water surface. */
export function createPoolWaterArchetype(
  params: AutoMovieArchetypePoolWater.IParams = {},
  seed?: number,
): AutoMovieArchetype.IAdmission<
  AutoMovieArchetype<"water", AutoMovieArchetypePoolWater.Dimension, null>
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "poolWater",
    units: POOL_WATER_UNITS,
    seed,
    fixed: { width: params.width, length: params.length },
    bands: POOL_WATER_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePoolWater(dimensions.value, params.id),
  );
}
