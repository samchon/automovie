import type { IAutoMovieMotionHumanGraspUse } from "@automovie/interface";

/**
 * A presentation request for every candidate grasp of one pickup.
 */
export type IGraspUseRequest = Omit<
  IAutoMovieMotionHumanGraspUse.IPresentedProps,
  "wrist"
>;
