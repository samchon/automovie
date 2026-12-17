import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * What a mat stance shows: the posture it stays nearest, where one is
 * authored, and the outcomes its whole body meets.
 */
export type IMatPose = Pick<
  IAutoMovieMotionHumanSupport.IStance,
  "prefer" | "shape" | "angles"
>;
