import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";

/** The unit of each bird dimension. */
export const BIRD_UNITS: Readonly<
  Record<AutoMovieArchetypeBird.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  span: "m",
  mass: "kg",
};
