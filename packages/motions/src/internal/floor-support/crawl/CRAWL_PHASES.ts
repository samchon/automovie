import type { IAutoMovieMotionHumanCrawl } from "@automovie/interface";

// Opposite hand and knee swing together, half a cycle from the other pair.
export const CRAWL_PHASES: Readonly<
  Record<IAutoMovieMotionHumanCrawl.Limb, number>
> = {
  leftHand: 0,
  rightKnee: 0,
  rightHand: 0.5,
  leftKnee: 0.5,
};
