import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { POOL_WATER_UNITS } from "./POOL_WATER_UNITS";
import { declarePoolWater } from "./declarePoolWater";

/** Declare a rectangular pool water surface. */
export function createPoolWaterArchetype(
  params: AutoMovieArchetypePoolWater.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
  return declarePoolWater(
    {
      family: "poolWater",
      units: POOL_WATER_UNITS,
      seed,
      fixed: { width: params.width, length: params.length },
      limits: {
        width: authoredLimit("m", "Authored width of the water across X"),
        length: authoredLimit("m", "Authored length of the water along Z"),
      },
    },
    params,
  );
}
