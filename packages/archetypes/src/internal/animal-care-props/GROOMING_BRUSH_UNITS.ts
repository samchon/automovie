import type { AutoMovieArchetypeGroomingBrush } from "../../animals/equine/AutoMovieArchetypeGroomingBrush";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Each grooming brush dimension's unit; `AutoMovieArchetypeGroomingBrush.UNITS`
 * is this table.
 */
export const GROOMING_BRUSH_UNITS: Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  length: "m",
  width: "m",
  bristle: "m",
};
