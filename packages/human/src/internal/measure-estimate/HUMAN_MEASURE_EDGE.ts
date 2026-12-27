import type { AutoMovieHumanSex } from "@automovie/interface";

/**
 * How many spreads from the mean the farthest of all surveyed people is expected: the normal
 * quantile of one in 2,208 women and one in 1,774 men.
 */
export const HUMAN_MEASURE_EDGE: Readonly<Record<AutoMovieHumanSex, number>> = {
  female: 3.32,
  male: 3.26,
};
