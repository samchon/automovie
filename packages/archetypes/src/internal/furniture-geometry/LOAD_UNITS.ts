import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";

/** Metres for the load's extents, kilograms for its own mass and its contents. */
export const LOAD_UNITS: Readonly<
  Record<AutoMovieArchetypeLoad.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  depth: "m",
  mass: "kg",
  load: "kg",
};
