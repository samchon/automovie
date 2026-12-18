import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";

/** Unit table shared by plate catalogue figures and the saucer bands. */
export const TABLEWARE_UNITS: Readonly<
  Record<AutoMovieArchetypeTableware.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
