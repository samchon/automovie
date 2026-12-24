import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import { ARMS_AHEAD } from "./ARMS_AHEAD";
import type { IExerciseMove } from "./IExerciseMove";
import { STANDING_SHAPE } from "./STANDING_SHAPE";
import { bothKnees } from "./shapes/bothKnees";

/**
 * A squat to each depth. The thighs stand 60, 45 and 0 degrees above the horizontal, the
 * shank leans ahead by what the knee folds beyond that.
 */
export const SQUATS = {
  quarter: {
    lowers: "out",
    rest: STANDING_SHAPE,
    effort: { pitch: 15, joints: { ...bothKnees(50), ...ARMS_AHEAD } },
  },
  half: {
    lowers: "out",
    rest: STANDING_SHAPE,
    effort: { pitch: 25, joints: { ...bothKnees(70), ...ARMS_AHEAD } },
  },
  parallel: {
    lowers: "out",
    rest: STANDING_SHAPE,
    effort: { pitch: 40, joints: { ...bothKnees(125), ...ARMS_AHEAD } },
  },
} as const satisfies Readonly<Record<IAutoMovieMotionHumanExercise.Depth, IExerciseMove>>;
