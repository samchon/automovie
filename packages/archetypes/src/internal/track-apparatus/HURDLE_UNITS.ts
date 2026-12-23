import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";

/** Each hurdle dimension's unit. */
export const HURDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeHurdle.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  footLength: "m",
  postThickness: "m",
  barHeight: "m",
  barDepth: "m",
  barEdge: "m",
  railHeight: "m",
  weight: "kg",
  weightLength: "m",
  weightHeight: "m",
  weightSetback: "m",
  mass: "kg",
};
