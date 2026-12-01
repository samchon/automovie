import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/*
 * A borrowed same-body forward-kinematics reader of a posture read.
 */
export type TrajectoryArmGoalResolution = Parameters<
  IAutoMovieMotionHumanActionPlan["posture"]
>[2];
