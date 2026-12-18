import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";

/** Each dimension's unit. */
export const AXILLARY_CRUTCH_UNITS: Readonly<
  Record<AutoMovieArchetypeAxillaryCrutch.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
