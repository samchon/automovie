import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

/**
 * Seconds of each phase (provisional): the crouch, the flight or the slide,
 * and the rest on the floor.
 */
export const PHASES: Readonly<
  Record<IAutoMovieMotionHumanDive.Kind, readonly [number, number, number]>
> = { dive: [0.3, 0.45, 0.6], slide: [0.2, 0.8, 0.5] };
