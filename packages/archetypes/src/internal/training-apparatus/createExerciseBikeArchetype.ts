import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_BANDS } from "./EXERCISE_BIKE_BANDS";
import { EXERCISE_BIKE_UNITS } from "./EXERCISE_BIKE_UNITS";
import { declareExerciseBike } from "./declareExerciseBike";

/** Draw and compile a stationary exercise bike (an indoor cycle). */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "exerciseBike",
    units: EXERCISE_BIKE_UNITS,
    seed,
    fixed: params,
    bands: EXERCISE_BIKE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareExerciseBike(dimensions.value, params.id),
  );
}
