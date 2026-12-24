import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { GROOMING_BRUSH_MODELS } from "./GROOMING_BRUSH_MODELS";
import { GROOMING_BRUSH_SOURCE } from "./GROOMING_BRUSH_SOURCE";

const { covalliero, eziGroom } = GROOMING_BRUSH_MODELS;

/**
 * Each grooming brush dimension's band, between the two body brushes read;
 * `AutoMovieArchetypeGroomingBrush.BANDS` is this table.
 */
export const GROOMING_BRUSH_BANDS: Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, IAutoMovieModelBand>> = {
  length: AutoMovieArchetypeBand.metres(
    covalliero.length,
    eziGroom.length,
    GROOMING_BRUSH_SOURCE,
  ),
  width: AutoMovieArchetypeBand.metres(
    covalliero.width,
    eziGroom.width,
    GROOMING_BRUSH_SOURCE,
  ),
  bristle: AutoMovieArchetypeBand.metres(
    eziGroom.bristle,
    covalliero.bristle,
    GROOMING_BRUSH_SOURCE,
  ),
};
