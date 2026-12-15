import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";

/**
 * Footfall offsets for the step-touch and box figures: lateral in shoulder
 * widths, forward in figure steps (`WORKOUT_DANCE_STEP`).
 */
export const WORKOUT_DANCE: Readonly<Record<
  AutoMovieMotionHumanWorkout.IDanceSteps["kind"],
  IAutoMovieMotionHumanFoot.IPattern<string>["pattern"]
>> = {
  stepTouch: [
    [true, -1, 0],
    [false, -1, 0],
    [false, 0, 0],
    [true, 0, 0],
  ],
  // The side step opens the stance by half a shoulder width, so the feet
  // stand about a shoulder width apart, as a box step's do.
  boxStep: [
    [true, 0, 1],
    [false, 0.5, 1],
    [true, 0.5, 1],
    [false, 0.5, 0],
    [true, 0, 0],
    [false, 0, 0],
  ],
};
