import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRopeLine } from "../../../../../templates/props/AutoMovieArchetypeRopeLine";

/** Each line dimension's unit. */
export const CORD_UNITS: Readonly<
  Record<AutoMovieArchetypeRopeLine.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  linearMass: "kg/m",
};
