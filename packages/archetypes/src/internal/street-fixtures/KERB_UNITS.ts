import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const KERB_UNITS: Readonly<
  Record<AutoMovieArchetypeKerb.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  unitHeight: "m",
  depth: "m",
  length: "m",
  batterWidth: "m",
  batterHeight: "m",
  mass: "kg",
};
