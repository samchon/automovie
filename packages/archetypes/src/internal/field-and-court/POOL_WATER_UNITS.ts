import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";

/** Both horizontal spans are measured in metres. */
export const POOL_WATER_UNITS: Readonly<
  Record<AutoMovieArchetypePoolWater.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
};
