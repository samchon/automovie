import type { IAutoMovieHumanBodyFat } from "@automovie/interface";

/**
 * Men's natural waist on omphalion waist and buttock circumference, mm:
 * `natural = 106.84 + 0.7868 omphalion + 0.0554 buttock`, ANSUR 1988 (Gordon et
 * al. 1989, NATICK/TR-89/044), R2 0.92. Inverted, it gives the navel-level
 * abdomen the men's circumference estimate reads.
 */
export const HUMAN_BODY_FAT_MEN_NATURAL_WAIST: IAutoMovieHumanBodyFat.IMenNaturalWaist = {
  a: 106.84,
  omphalion: 0.7868,
  buttock: 0.0554,
};
