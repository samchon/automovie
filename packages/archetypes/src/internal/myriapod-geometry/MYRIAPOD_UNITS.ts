import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";

/** Units of the measurements. */
export const MYRIAPOD_UNITS: Readonly<
  Record<AutoMovieArchetypeMyriapod.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
