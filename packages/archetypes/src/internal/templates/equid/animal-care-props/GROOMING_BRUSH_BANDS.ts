import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { GROOMING_BRUSH_MODELS } from "./GROOMING_BRUSH_MODELS";
import { GROOMING_BRUSH_SOURCE } from "./GROOMING_BRUSH_SOURCE";

const { covalliero, eziGroom } = GROOMING_BRUSH_MODELS;

/**
 * Each grooming brush dimension's band, between the two body brushes read;
 * `AutoMovieArchetypeGroomingBrush.BANDS` is this table.
 */
export const GROOMING_BRUSH_BANDS: Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, IAutoMovieModelBand>> = {
  length: AutoMovieArchetypeDraw.band("m", 
    covalliero.length,
    eziGroom.length,
    GROOMING_BRUSH_SOURCE,
  ),
  width: AutoMovieArchetypeDraw.band("m", 
    covalliero.width,
    eziGroom.width,
    GROOMING_BRUSH_SOURCE,
  ),
  bristle: AutoMovieArchetypeDraw.band("m", 
    eziGroom.bristle,
    covalliero.bristle,
    GROOMING_BRUSH_SOURCE,
  ),
};
