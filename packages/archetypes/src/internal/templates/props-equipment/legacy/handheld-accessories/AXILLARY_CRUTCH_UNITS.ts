import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAxillaryCrutch } from "../../../../../templates/props/AutoMovieArchetypeAxillaryCrutch";

/** Each dimension's unit. */
export const AXILLARY_CRUTCH_UNITS: Readonly<
  Record<AutoMovieArchetypeAxillaryCrutch.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  gripLength: "m",
  gripDiameter: "m",
  gripHeight: "m",
  splitHeight: "m",
  railHeight: "m",
  padWidth: "m",
  padHeight: "m",
  padDepth: "m",
};
