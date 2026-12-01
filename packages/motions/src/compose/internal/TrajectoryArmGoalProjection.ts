import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/*
 * A borrowed same-body range-of-motion projector of a posture read.
 */
export type TrajectoryArmGoalProjection = Parameters<
  IAutoMovieMotionHumanActionPlan["posture"]
>[3];
