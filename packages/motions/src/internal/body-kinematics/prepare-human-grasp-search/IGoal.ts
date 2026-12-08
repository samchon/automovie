import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";

export type IGoal =
  | ((turn: number, tilt: number) => IAutoMovieMotionHumanHand.IWrist)
  | readonly IHumanGraspPlacement[];
