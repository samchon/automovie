import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../../../templates/animals/AutoMovieArchetypeFish";

/** The unit of each fish dimension. */
export const FISH_UNITS: Readonly<
  Record<AutoMovieArchetypeFish.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  peduncle: "m",
  mass: "kg",
  dorsal: "",
  sections: "",
};
