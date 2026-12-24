import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";

/**
 * A spent .30-06 Springfield case, the M1903's ammunition. The page names no
 * drawing for its figures.
 *
 * @reference [Wikipedia, .30-06 Springfield](https://en.wikipedia.org/wiki/.30-06_Springfield):
 *   the case's length and its base, rim and neck diameters.
 */
export const STAGE_CASING = {
  length: 0.0633,
  base: 0.01196,
  diameter: 0.01204,
  neck: 0.00865,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStageCasing.Dimension, number>>
>;
