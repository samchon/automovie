import type { AutoMovieArchetypeGroomingBrush } from "../../animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { GROOMING_BRUSH_SOURCE } from "./GROOMING_BRUSH_SOURCE";

/**
 * Each grooming brush dimension's band, between the two body brushes read;
 * `AutoMovieArchetypeGroomingBrush.BANDS` is this table.
 */
export const GROOMING_BRUSH_BANDS: Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, IAutoMovieArchetypeBand>> = {
  length: AutoMovieArchetypeBand.metres(0.17, 0.2, GROOMING_BRUSH_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.08, 0.085, GROOMING_BRUSH_SOURCE),
  bristle: AutoMovieArchetypeBand.metres(0.025, 0.03, GROOMING_BRUSH_SOURCE),
};
