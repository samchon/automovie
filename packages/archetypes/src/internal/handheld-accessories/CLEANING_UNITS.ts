import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CLEANING_UNITS: Readonly<
  Record<AutoMovieArchetypeCleaning.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
};
