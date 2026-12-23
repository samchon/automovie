import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";

/** Each dimension's unit. */
export const PELL_UNITS: Readonly<
  Record<AutoMovieArchetypePell.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
  footSpan: "m",
  footWidth: "m",
  footHeight: "m",
  braceHeight: "m",
  braceWidth: "m",
  buried: "m",
};
