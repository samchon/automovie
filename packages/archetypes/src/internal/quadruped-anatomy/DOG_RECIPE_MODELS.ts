import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";

/** Each dog cohort's measured height at the withers and girth, the means of `DOG_BODY_MEASURES`, in metres. */
export const DOG_RECIPE_MODELS: Readonly<
  Record<DogCohort, Readonly<{ withersHeight: number; girth: number }>>
> = {
  pet: { withersHeight: DOG_BODY_MEASURES.pet.withers, girth: DOG_BODY_MEASURES.pet.girth },
  show: { withersHeight: DOG_BODY_MEASURES.show.withers, girth: DOG_BODY_MEASURES.show.girth },
  sled: { withersHeight: DOG_BODY_MEASURES.sled.withers, girth: DOG_BODY_MEASURES.sled.girth },
};
