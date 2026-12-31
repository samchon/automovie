import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../../../templates/gym/AutoMovieArchetypeExerciseMat";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { EXERCISE_MAT_LOOKS } from "../training-apparatus/EXERCISE_MAT_LOOKS";
import { EXERCISE_MAT_SIZES } from "../training-apparatus/EXERCISE_MAT_SIZES";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/** A mat laid out over the origin with its length along `Z`, or rolled up along `X`. */
export function declareExerciseMatPart(
  input: AutoMovieArchetypeExerciseMat.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeExerciseMat.Kind = input.kind ?? "gym";
  const read =
    input.kind === "yoga"
      ? EXERCISE_MAT_SIZES.yoga[input.size ?? "71in"]
      : EXERCISE_MAT_SIZES.gym[input.size ?? "74in"];
  const {
    length = read.length,
    width = read.width,
    thickness = read.thickness,
    massKg = read.mass,
    material = "foam",
    color = EXERCISE_MAT_LOOKS[kind].color,
    rolled,
    pressed,
  } = input;
  const matter = { material, color, weight: { type: "measured", kg: massKg } } as const;
  const radius: Measure = MEASURE.times(0.5, rolled?.diameter ?? 0);
  const mat: IStandingBodies.IBody =
    rolled === undefined
      ? {
          solids: {
            mat: {
              ...matter,
              shape: { type: "box", width, height: thickness, depth: length },
              at: [0, MEASURE.times(0.5, thickness), 0],
              drawing: dressOf(TRAINING_DRESSES.exerciseMat, "mat"),
            },
          },
          sites: {
            top: {
              at: [0, thickness, 0],
              surface: { type: "rectangle", width, depth: length },
            },
          },
        }
      : {
          solids: {
            mat: {
              ...matter,
              shape: roundRod(
                width,
                radius,
                radius,
                rolled.core !== undefined ? MEASURE.times(0.5, rolled.core) : undefined,
              ),
              at: [MEASURE.times(-0.5, width), radius, 0],
              turn: PART_FRAMES.Y_TO_POS_X_ROLL,
              drawing: dressOf(TRAINING_DRESSES.rolledMat, "mat"),
            },
          },
          sites: {
            roll: {
              at: [0, radius, 0],
              surface: { type: "span", length: width, radius },
              holds: { turnX: { type: "open" } },
            },
          },
        };
  return declareStandingBodies({
    base: "mat",
    bodies: { mat },
    ...(pressed !== undefined ? { rig: { materials: [{ id: material, pressed }] } } : {}),
  });
}
