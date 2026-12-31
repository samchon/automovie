import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../../../templates/animals/AutoMovieArchetypeInsect";

/** The unit of each insect dimension. */
export const INSECT_UNITS: Readonly<
  Record<AutoMovieArchetypeInsect.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
