import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";

/** Units of the pillow measurements. */
export const PILLOW_UNITS: Readonly<
  Record<AutoMovieArchetypePillow.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  seam: "m",
  mass: "kg",
};
