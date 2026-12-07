import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { Bones } from "./Bones";

/**
 * The reached wrist and palm contact in the actual lower body's frame.
 */
export type Goal = (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  placed?: Bones,
) => IAutoMovieHumanLimbGoal;
