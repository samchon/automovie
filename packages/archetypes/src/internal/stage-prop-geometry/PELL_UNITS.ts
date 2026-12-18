import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PELL_UNITS: Readonly<
  Record<AutoMovieArchetypePell.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
};
