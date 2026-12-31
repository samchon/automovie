import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDumbbell } from "../../../../templates/gym/AutoMovieArchetypeDumbbell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DUMBBELL_UNITS: Readonly<
  Record<
    AutoMovieArchetypeDumbbell.Dimension,
    AutoMovieModelUnit
  >
> = {
  handle: "m",
  squat: "",
  diameter: "m",
  mass: "kg",
};
