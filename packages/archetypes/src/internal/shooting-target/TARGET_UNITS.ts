import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";

/** Each target dimension's unit. */
export const TARGET_UNITS: Readonly<
  Record<AutoMovieArchetypeTarget.Dimension, AutoMovieModelUnit>
> = {
  face: "m",
  width: "m",
  height: "m",
  depth: "m",
  layer: "m",
  middle: "m",
  mass: "kg",
};
