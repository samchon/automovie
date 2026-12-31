import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../../../templates/gym/AutoMovieArchetypeKettlebell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const KETTLEBELL_UNITS: Readonly<
  Record<AutoMovieArchetypeKettlebell.Dimension, AutoMovieModelUnit>
> = {
  window: "m",
  height: "m",
  diameter: "m",
  handleDiameter: "m",
  mass: "kg",
  base: "m",
};
