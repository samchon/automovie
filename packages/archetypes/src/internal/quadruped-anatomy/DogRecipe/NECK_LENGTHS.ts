import { measureDogNeckLength } from "../measureDogNeckLength";
import type { DogCohort } from "../DogCohort";

import { MODELS } from "./MODELS";

export const NECK_LENGTHS: Readonly<Record<DogCohort, number>> = {
  pet: measureDogNeckLength("pet", MODELS.pet),
  show: measureDogNeckLength("show", MODELS.show),
  sled: measureDogNeckLength("sled", MODELS.sled),
};
