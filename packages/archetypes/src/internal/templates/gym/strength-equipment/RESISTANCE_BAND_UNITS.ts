import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../../../templates/gym/AutoMovieArchetypeResistanceBand";

/** The unit of each dimension of a resistance band of either kind. */
export const RESISTANCE_BAND_UNITS: Readonly<
  Record<AutoMovieArchetypeResistanceBand.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  stretch: "m",
  mass: "kg",
  pull: "N",
  width: "m",
  thickness: "m",
  opening: "m",
  diameter: "m",
  handleLength: "m",
  handleDiameter: "m",
  strap: "m",
  strapDiameter: "m",
};
