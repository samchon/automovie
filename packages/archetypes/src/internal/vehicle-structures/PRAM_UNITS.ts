import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PRAM_UNITS: Readonly<
  Record<AutoMovieArchetypePram.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  handleHeight: "m",
  mass: "kg",
};
