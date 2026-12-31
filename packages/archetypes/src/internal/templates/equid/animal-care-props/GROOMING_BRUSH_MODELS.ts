import type { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";

/** Each maker's three measurements of one body brush, metres. */
export const GROOMING_BRUSH_MODELS = {
  covalliero: { length: 0.17, width: 0.08, bristle: 0.03 },
  eziGroom: { length: 0.2, width: 0.085, bristle: 0.025 },
} satisfies Readonly<
  Record<string, Readonly<Record<AutoMovieArchetypeGroomingBrush.Dimension, number>>>
>;
