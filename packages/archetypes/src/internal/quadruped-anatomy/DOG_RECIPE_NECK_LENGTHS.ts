import { measureDogNeckLength } from "./measureDogNeckLength";
import type { DogCohort } from "./DogCohort";

import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";

/** Measured neutral neck lengths for the three rest rigs. */
export const DOG_RECIPE_NECK_LENGTHS: Readonly<Record<DogCohort, number>> = {
  pet: measureDogNeckLength("pet", DOG_RECIPE_MODELS.pet),
  show: measureDogNeckLength("show", DOG_RECIPE_MODELS.show),
  sled: measureDogNeckLength("sled", DOG_RECIPE_MODELS.sled),
};
