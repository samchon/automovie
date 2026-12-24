import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";

/** Units of the measurements. */
export const FROG_UNITS: Readonly<
  Record<AutoMovieArchetypeFrog.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
