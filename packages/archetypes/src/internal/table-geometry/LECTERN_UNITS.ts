import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";

/** Each lectern dimension's unit. */
export const LECTERN_UNITS: Readonly<
  Record<AutoMovieArchetypeLectern.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  slope: "degrees",
  slab: "m",
  panel: "m",
  pitch: "degrees",
  rise: "m",
  run: "m",
  seat: "m",
  mass: "kg",
};
