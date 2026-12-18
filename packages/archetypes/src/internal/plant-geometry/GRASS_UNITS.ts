import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";

/** The unit of each grass dimension. */
export const GRASS_UNITS: Readonly<
  Record<AutoMovieArchetypeGrass.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  blade: "m",
  bladeWidth: "m",
  mass: "kg",
};
