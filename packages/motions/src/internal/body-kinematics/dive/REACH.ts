import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

/**
 * How far the hips joint travels, statures: to the side in a dive, ahead in a
 * slide (provisional).
 */
export const REACH: Readonly<Record<IAutoMovieMotionHumanDive.Kind, number>> =
  {
    dive: 0.8,
    slide: 0.7,
  };
