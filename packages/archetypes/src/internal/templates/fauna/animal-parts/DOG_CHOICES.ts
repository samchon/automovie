import { kindsOf } from "../authored-measures/kindsOf";
import type { DogCohort } from "../quadruped-anatomy/DogCohort";
import { DOG_RECIPE_MODELS } from "../quadruped-anatomy/DOG_RECIPE_MODELS";

export const DOG_CHOICES = {
  cohort: kindsOf<DogCohort>(DOG_RECIPE_MODELS),
} as const;
