import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The arms' pump: shoulder swing, the elbow's mean flexion and its swing,
 * degrees (provisional).
 */
export const HUMAN_RACE_GAIT_ARMS: Readonly<IAutoMovieMotionHumanWalkGait["arms"]> = {
  shoulder: 35,
  elbow: 90,
  swing: 10,
};
