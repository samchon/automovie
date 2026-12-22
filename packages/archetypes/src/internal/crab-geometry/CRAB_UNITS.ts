import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";

/** Units of the measurements. */
export const CRAB_UNITS: Readonly<
  Record<AutoMovieArchetypeCrab.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  mass: "kg",
};
