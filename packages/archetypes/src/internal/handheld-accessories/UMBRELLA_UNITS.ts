import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const UMBRELLA_UNITS: Readonly<
  Record<AutoMovieArchetypeUmbrella.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  canopy: "m",
  gripDiameter: "m",
  mass: "kg",
};
