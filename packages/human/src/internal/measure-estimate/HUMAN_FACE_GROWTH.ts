import type { AutoMovieHumanSex } from "@automovie/interface";

/**
 * What share of its adult breadth a face lacks with each share of the adult stature that the person lacks: the least squares over the
 * means at 1, 4, 8 and 12 years against those at 18 (PMC13796033, 183 boys and 192 girls).
 */
export const HUMAN_FACE_GROWTH: Readonly<Record<AutoMovieHumanSex, number>> = {
  female: 0.425,
  male: 0.442,
};
