import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { EXERCISE_MAT_BANDS } from "./EXERCISE_MAT_BANDS";
import { EXERCISE_MAT_SIZES } from "./EXERCISE_MAT_SIZES";
import { EXERCISE_MAT_UNITS } from "./EXERCISE_MAT_UNITS";
import { declareExerciseMat } from "./declareExerciseMat";

/** Draw and compile a thin yoga mat or a thicker gym mat. */
export function createExerciseMat(
  params: AutoMovieArchetypeExerciseMat.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeExerciseMat.Affordance,
  AutoMovieArchetypeExerciseMat.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeExerciseMat.Dimension,
    {
      kind: AutoMovieArchetypeExerciseMat.Kind;
      size?: AutoMovieArchetypeExerciseMat.Size;
    }
  >({
    family: "exerciseMat",
    units: EXERCISE_MAT_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          yoga: {
            bands: EXERCISE_MAT_BANDS.yoga,
            choices: {
              size: {
                value: params.size,
                options: {
                  "71in": { figures: EXERCISE_MAT_SIZES.yoga["71in"] },
                  "85in": { figures: EXERCISE_MAT_SIZES.yoga["85in"] },
                },
              },
            },
          },
          gym: { bands: EXERCISE_MAT_BANDS.gym },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareExerciseMat(dimensions.value, params.id),
  );
}
