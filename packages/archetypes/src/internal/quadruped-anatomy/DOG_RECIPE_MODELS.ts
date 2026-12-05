import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { dogModelDimensions } from "./dogModelDimensions";
import type { DogCohort } from "./DogCohort";

/** Authored body dimensions for the supported dog cohorts. */
export const DOG_RECIPE_MODELS: Readonly<
  Record<
    DogCohort,
    Readonly<
      Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
    >
  >
> = {
  pet: dogModelDimensions("pet"),
  show: dogModelDimensions("show"),
  sled: dogModelDimensions("sled"),
};
