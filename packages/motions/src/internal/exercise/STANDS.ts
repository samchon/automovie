import { HANGING } from "../whole-body/HANGING";
import type { IExerciseCourse } from "./IExerciseCourse";

/** Upright on both feet, with arms that hang. */
export const STANDS = {
  hips: {},
  arms: HANGING,
} as const satisfies IExerciseCourse.IPose;
