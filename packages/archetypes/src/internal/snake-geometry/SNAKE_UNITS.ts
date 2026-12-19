import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";

/** The unit of each snake dimension. */
export const SNAKE_UNITS: Readonly<
  Record<AutoMovieArchetypeSnake.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
};
