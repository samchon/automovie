import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";
import { centimetreQuadrupedMeasures } from "./centimetreQuadrupedMeasures";

/** Each dog cohort's measured height at the withers and girth, the means of `DOG_BODY_MEASURES`, in metres. */
export const DOG_RECIPE_MODELS: Readonly<
  Record<DogCohort, Readonly<ReturnType<typeof centimetreQuadrupedMeasures>>>
> = {
  pet: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.pet),
  show: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.show),
  sled: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.sled),
};
