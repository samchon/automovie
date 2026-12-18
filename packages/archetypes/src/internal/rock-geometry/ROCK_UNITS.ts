import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const ROCK_UNITS: Readonly<
  Record<AutoMovieArchetypeRock.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  gravity: "",
};
