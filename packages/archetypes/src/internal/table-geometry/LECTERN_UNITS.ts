import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";

/**
 * Uses metres for geometry, degrees for the reading slope and kilograms for
 * body mass.
 */
export const LECTERN_UNITS: Readonly<
  Record<AutoMovieArchetypeLectern.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  slope: "degrees",
  mass: "kg",
};
