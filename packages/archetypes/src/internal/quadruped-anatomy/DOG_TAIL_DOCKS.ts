import type { DogCohort } from "./DogCohort";

/**
 * How far behind the hip joint each cohort's tail leaves the rump at the
 * measured tail-base height, as a fraction of the height at the withers.
 */
export const DOG_TAIL_DOCKS: Readonly<Record<DogCohort, number>> = {
  pet: 0.018436,
  show: 0.03693,
  sled: 0.040962,
};
