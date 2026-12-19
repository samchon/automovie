import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";

/** Each rake dimension's unit. */
export const RAKE_UNITS: Readonly<
  Record<AutoMovieArchetypeRake.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  mass: "kg",
};
