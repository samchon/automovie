import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The sneak (provisional): its Froude number, a third of the slow walk's; its
 * step as a share of the walking step at that number; how far the pelvis
 * rides below a walk's, hip heights; and the arm's small swing with the elbow
 * bent.
 */
export const HUMAN_GAIT_SNEAK: Readonly<ISNEAKItem> = {
  froude: 0.04,
  step: 0.8,
  drop: 0.05,
  arms: { shoulder: 2, elbow: 30, swing: 0 },
};

/**
 * The record of `ISNEAKItem`'s site.
 */
type ISNEAKItem = {
  froude: number;
  step: number;
  drop: number;
  arms: IAutoMovieMotionHumanWalkGait["arms"];
};
