import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";

/** Forward and lateral footfall offsets for the step-touch and box figures. */
export const WORKOUT_DANCE: Readonly<Record<
  Exclude<AutoMovieMotionHumanWorkout.IDance["kind"], "bounce" | "sway">,
  IAutoMovieMotionHumanFoot.IPattern<string>["pattern"]
>> = {
  stepTouch: [
    [true, -1, 0],
    [false, -1, 0],
    [false, 0, 0],
    [true, 0, 0],
  ],
  boxStep: [
    [true, 0, 1],
    [false, 1, 1],
    [true, 1, 1],
    [false, 1, 0],
    [true, 0, 0],
    [false, 0, 0],
  ],
};
