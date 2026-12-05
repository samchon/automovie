import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

/**
 * The turn about the kind's axis when landed, degrees (provisional): a
 * quarter onto the side in a dive, leaning back in a slide.
 */
export const TURN: Readonly<Record<IAutoMovieMotionHumanDive.Kind, number>> =
  { dive: 90, slide: -55 };
