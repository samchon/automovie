import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";

/**
 * Each grooming brush dimension's unit; `AutoMovieArchetypeGroomingBrush.UNITS`
 * is this table.
 */
export const GROOMING_BRUSH_UNITS: Readonly<
  Record<AutoMovieArchetypeGroomingBrush.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  bristle: "m",
};
