import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";

/** Each dimension's unit. */
export const SPINNING_ROD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpinningRod.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  gripDiameter: "m",
  maximumLength: "m",
  mass: "kg",
  retrieve: "m",
  crank: "m",
};
