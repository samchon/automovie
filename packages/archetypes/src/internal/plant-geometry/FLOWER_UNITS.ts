import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";

/** The unit of each flower dimension. */
export const FLOWER_UNITS: Readonly<
  Record<AutoMovieArchetypeFlower.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  bloom: "m",
  leaf: "m",
  radius: "m",
  tilt: "degrees",
  incline: "degrees",
  rise: "m",
  mass: "kg",
};
