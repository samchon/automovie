import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../../../templates/animals/AutoMovieArchetypeMyriapod";

/** Units of the measurements. */
export const MYRIAPOD_UNITS: Readonly<
  Record<AutoMovieArchetypeMyriapod.DrawKey, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
  segments: "",
  legless: "",
};
