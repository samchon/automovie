import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BARBELL_UNITS: Readonly<
  Record<AutoMovieArchetypeBarbell.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  grip: "m",
  hand: "m",
  stack: "m",
  disc: "m",
  load: "kg",
  between: "m",
  shoulder: "m",
  sleeve: "m",
  whip: "m",
};
