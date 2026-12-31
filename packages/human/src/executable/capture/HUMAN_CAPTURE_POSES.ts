/**
 * Every matrix a person's realistic skin can be drawn in. `outfit-cartoon` is
 * `outfit` drawn like a comic.
 */
export const HUMAN_CAPTURE_POSES = [
  "style-outfit",
  "dressed",
  "sports",
  "hair-matrix",
  "lash-matrix",
  "blink-matrix",
  "expression-matrix",
  "mouth-matrix",
  "tongue-matrix",
  "viseme-matrix",
  "combined-matrix",
  "mannequin",
  "pose-matrix",
  "pose-closeups",
  "body-matrix",
  "body-closeups",
  "abduction",
  "arm-closeups",
  "leg-closeups",
  "hip-flexion",
  "contact-matrix-before",
  "contact-matrix",
  "underwear",
  "outfit",
  "outfit-coat",
  "outfit-hoodie",
  "outfit-cartoon",
  "report",
  "report-dressed",
] as const;

/** A named matrix, a commissioned survey, the separate clothed comparison or the head down to the neck. */
export type HumanCaptureMatrixName = (typeof HUMAN_CAPTURE_POSES)[number] | "survey" | "portrait" | "head";
