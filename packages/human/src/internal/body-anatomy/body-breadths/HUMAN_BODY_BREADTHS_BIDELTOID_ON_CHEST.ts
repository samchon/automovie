import type {
  AutoMovieHumanSexPair,
  IAutoMovieAffineCoefficients,
} from "@automovie/interface";

/**
 * Bideltoid breadth (`BIDELTOID_BRTH`) on chest circumference, ANSUR 1988:
 * R2 0.59 and 0.70, residual SD 14.6 and 14.3 mm, the best of the Human's
 * inputs (the natural waist and buttock girths 0.54 and 0.49 in women,
 * biacromial breadth 0.40, stature 0.14). The shoulder circumference over
 * the deltoids would predict it at 0.86 and 0.87, but is not an input.
 */
export const HUMAN_BODY_BREADTHS_BIDELTOID_ON_CHEST: AutoMovieHumanSexPair<IAutoMovieAffineCoefficients> =
  [
    { a: 185.09, b: 0.2729 },
    { a: 180.94, b: 0.3135 },
  ];
