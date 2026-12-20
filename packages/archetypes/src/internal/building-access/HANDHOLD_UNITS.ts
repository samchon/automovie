import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HANDHOLD_UNITS: Readonly<
  Record<AutoMovieArchetypeHandhold.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  length: "m",
  run: "m",
  tape: "m",
  mass: "kg",
};
