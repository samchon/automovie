import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";

/** Units of the fixed reference dimensions. */
export const DOUBLE_SCULL_UNITS: Readonly<
  Record<AutoMovieArchetypeDoubleScull.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  oarLength: "m",
  mass: "kg",
};
