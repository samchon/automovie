import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const GLOVE_UNITS: Readonly<
  Record<AutoMovieArchetypeGlove.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
};
