import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";
import { POOL_WATER_UNITS } from "./POOL_WATER_UNITS";
import { declarePoolWater } from "./declarePoolWater";

/** Declare a rectangular pool water surface. */
export function createPoolWaterArchetype(
  params: AutoMovieArchetypePoolWater.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
  return declarePoolWater({
    family: "poolWater",
    units: POOL_WATER_UNITS,
    seed,
    fixed: { width: params.width, length: params.length },
    limits: {
      width: { unit: "m", required: true, minimum: 2.5, maximum: 25, source: "Authored pool staging width" },
      length: { unit: "m", required: true, minimum: 5, maximum: 50, source: "Authored pool staging length" },
    },
  }, params);
}
