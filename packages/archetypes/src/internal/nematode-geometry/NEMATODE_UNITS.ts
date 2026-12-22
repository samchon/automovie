import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";

/** Units of the measurements. */
export const NEMATODE_UNITS: Readonly<
  Record<AutoMovieArchetypeNematode.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
