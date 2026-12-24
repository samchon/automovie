import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";

/** Units of the measurements. */
export const HARP_UNITS: Readonly<
  Record<AutoMovieArchetypeHarp.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  depth: "m",
  shoulderHeight: "m",
  neckRise: "m",
  footHeight: "m",
  boxWidth: "m",
  boxThickness: "m",
  pillarDiameter: "m",
  neckWidth: "m",
  stringDiameter: "m",
  mass: "kg",
};
