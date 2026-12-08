/**
 * Station spacing of the layers and derived outlines of a sewn family, mm.
 * Each part adds stations of its own where its section turns fast, so 4 mm is
 * admitted whole; at 2 mm the engine read one toe's middle section as
 * degenerate, and at 8 mm it refuses the arm's face.
 */
export const HUMAN_F1_LAYER_MM: number = 4;
