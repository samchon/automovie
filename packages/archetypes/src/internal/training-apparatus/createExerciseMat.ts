import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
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
  const { length, width, thickness, mass, rolled } = params;
  const stated = { length, width, thickness, mass };
  // A mat measured whole is of no catalogue size.
  const measured = Object.values(stated).every((value) => value !== undefined) &&
    params.size === undefined;
  return declareExerciseMat({
    family: "exerciseMat",
    units: EXERCISE_MAT_UNITS,
    seed,
    fixed: { ...stated, roll: rolled?.diameter, core: rolled?.core },
    limits: {
      ...(measured
        ? authoredLimits<AutoMovieArchetypeExerciseMat.Dimension>(EXERCISE_MAT_UNITS, {
            length: "The mat has a length.",
            width: "The mat has a width.",
            thickness: "The mat has a thickness.",
            mass: "The mat is weighed.",
          })
        : {}),
      ...(rolled === undefined
        ? {}
        : { roll: authoredLimit<AutoMovieArchetypeExerciseMat.Dimension>("m", "The roll has a diameter.") }),
      ...(rolled?.core === undefined
        ? {}
        : {
            core: {
              ...authoredLimit<AutoMovieArchetypeExerciseMat.Dimension>("m", "The hole lies inside the roll."),
              maximum: "roll" as const, open: "both" as const,
            },
          }),
    },
    choices: measured ? { kind: { value: params.kind, options: { yoga: {}, gym: {} } } } : {
      kind: {
        value: params.kind,
        options: {
          yoga: {
            ...statedOrPublished<AutoMovieArchetypeExerciseMat.Dimension>(EXERCISE_MAT_BANDS.yoga, EXERCISE_MAT_UNITS, stated),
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
            ...statedOrPublished<AutoMovieArchetypeExerciseMat.Dimension>(EXERCISE_MAT_BANDS.gym, EXERCISE_MAT_UNITS, stated),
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
