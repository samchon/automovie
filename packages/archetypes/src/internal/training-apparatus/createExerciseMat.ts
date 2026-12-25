import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { EXERCISE_MAT_SIZES } from "./EXERCISE_MAT_SIZES";
import { EXERCISE_MAT_UNITS } from "./EXERCISE_MAT_UNITS";
import { declareExerciseMat } from "./declareExerciseMat";

type Dimension = AutoMovieArchetypeExerciseMat.Dimension;

/** Declare a mat of the author's own sizes, or a yoga or gym mat that was read. */
export function createExerciseMat(
  params: AutoMovieArchetypeExerciseMat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeExerciseMat.Affordance, Dimension> {
  const { kind, length, width, thickness, mass, rolled } = params;
  const read: Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>> =
    kind === undefined ? {} : EXERCISE_MAT_SIZES[kind];
  const options: Record<string, IAutoMovieModelOption<Dimension>> = {};
  for (const [name, figures] of Object.entries(read))
    options[name] = { figures };
  return declareExerciseMat({
    family: "exerciseMat",
    units: EXERCISE_MAT_UNITS,
    seed,
    fixed: { length, width, thickness, mass, roll: rolled?.diameter, core: rolled?.core },
    limits: {
      ...authoredLimits<Dimension>(EXERCISE_MAT_UNITS, {
        length: "The mat has a length.",
        width: "The mat has a width.",
        thickness: "The mat has a thickness.",
        mass: "The mat is weighed.",
        ...(rolled === undefined ? {} : { roll: "The roll has a diameter." }),
      }),
      ...(rolled?.core === undefined
        ? {}
        : {
            core: {
              required: true, minimum: 0, maximum: "roll", open: "both", unit: "m",
              source: "The hole lies inside the roll.",
            },
          } as const),
    },
    choices: kind === undefined ? {} : { size: { value: params.size, options } },
  }, params);
}
