import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import type { DogCohort } from "./DogCohort";
import { centimetreQuadrupedMeasures } from "./centimetreQuadrupedMeasures";

/** Authored body dimensions for the supported dog cohorts. */
export const DOG_RECIPE_MODELS: Readonly<
  Record<
    DogCohort,
    Readonly<
      Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
    >
  >
> = {
  pet: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.pet),
  show: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.show),
  sled: centimetreQuadrupedMeasures(DOG_BODY_MEASURES.sled),
};
