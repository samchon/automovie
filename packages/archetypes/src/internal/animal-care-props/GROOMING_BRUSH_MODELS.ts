import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";

/** Each maker's three measurements of one body brush, metres. */
export const GROOMING_BRUSH_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeGroomingBrush.Model, "specimen">,
    Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, number>>
  >
> = {
  covalliero: { length: 0.17, width: 0.08, bristle: 0.03 },
  eziGroom: { length: 0.2, width: 0.085, bristle: 0.025 },
};
