import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { EXERCISE_MAT_BANDS } from "./EXERCISE_MAT_BANDS";
import { EXERCISE_MAT_SIZES } from "./EXERCISE_MAT_SIZES";
import { EXERCISE_MAT_UNITS } from "./EXERCISE_MAT_UNITS";
import { declareExerciseMat } from "./declareExerciseMat";

/** Declare a thin yoga mat or a thicker gym mat. */
export function createExerciseMat(
  params: AutoMovieArchetypeExerciseMat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseMat.Affordance,
  AutoMovieArchetypeExerciseMat.Dimension
> {
  return declareExerciseMat({
    family: "exerciseMat",
    units: EXERCISE_MAT_UNITS,
    seed,
    fixed: { length: params.length, width: params.width, thickness: params.thickness, mass: params.mass },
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
          gym: {
            bands: EXERCISE_MAT_BANDS.gym,
            choices: {
              size: {
                value: params.size,
                options: {
                  "74in": { figures: EXERCISE_MAT_SIZES.gym["74in"] },
                  "73.2in": { figures: EXERCISE_MAT_SIZES.gym["73.2in"] },
                },
              },
            },
          },
        },
      },
    },
  }, params);
}
