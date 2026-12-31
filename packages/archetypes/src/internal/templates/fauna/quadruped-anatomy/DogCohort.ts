import type { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";

/**
 * Husky measurement groups `pet`, `show` and `sled`, selected as whole
 * cohorts.
 */
export type DogCohort = keyof typeof DOG_BODY_MEASURES;
