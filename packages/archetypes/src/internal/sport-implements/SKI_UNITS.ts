import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";

/** Each ski dimension's unit, which its band and any model's figure share. */
export const SKI_UNITS: Readonly<
  Record<AutoMovieArchetypeSki.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  thickness: "m",
  mass: "kg",
};
