import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../props/tool/AutoMovieArchetypeSpinningRod";

/** Each dimension's unit. */
export const SPINNING_ROD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpinningRod.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  mass: "kg",
  retrieve: "m",
  crank: "m",
};
