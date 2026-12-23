import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";

/** Each dimension's unit. */
export const LURE_UNITS: Readonly<
  Record<AutoMovieArchetypeLure.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  thickness: "m",
  lip: "m",
  hook: "m",
  wire: "m",
  mass: "kg",
};
