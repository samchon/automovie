import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../../../templates/animals/AutoMovieArchetypeCrab";

/** Units of the measurements. */
export const CRAB_UNITS: Readonly<
  Record<AutoMovieArchetypeCrab.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  mass: "kg",
};
