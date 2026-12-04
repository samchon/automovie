import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { dogModelDimensions } from "../dogModelDimensions";
import type { DogCohort } from "../DogCohort";

export const MODELS: Readonly<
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
