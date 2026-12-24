import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BAR_UNITS: Readonly<
  Record<AutoMovieArchetypeBar.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  length: "m",
  post: "m",
  gap: "m",
  mass: "kg",
};
