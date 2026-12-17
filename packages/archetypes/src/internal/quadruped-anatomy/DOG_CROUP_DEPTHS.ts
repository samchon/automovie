import type { DogCohort } from "./DogCohort";

/**
 * Half the distance from each cohort's loin, on the barrel's axis above the hip
 * joints, to its point of buttock, as a fraction of the height at the withers.
 *
 * Each is `hypot(hipDrop - along * girth / withers, buttockBehind) / 2`, with
 * `hipDrop` 0.1304 and `buttockBehind` 0.1259 of `DOG_SKELETON_SITES`, the
 * girth and withers of `DOG_BODY_MEASURES` and the chest section's `along`,
 * 0.17463357990152262.
 */
export const DOG_CROUP_DEPTHS: Readonly<Record<DogCohort, number>> = {
  pet: 0.07349547540165895,
  show: 0.07011919168538125,
  sled: 0.06923783879527304,
};
