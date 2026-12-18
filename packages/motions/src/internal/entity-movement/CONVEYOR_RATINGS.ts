import type { IAutoMovieMotionFixture, IAutoMovieMotionTravelBand } from "@automovie/interface";

/**
 * The greatest rated speed by incline under EN 115-1: an escalator runs at
 * most 0.75 m/s up to 30 degrees and 0.5 m/s up to 35, a moving walkway at
 * most 0.75 m/s up to 12 degrees (KONE, Escalator planning guide, section
 * 5.4).
 */
export const CONVEYOR_RATINGS: Readonly<
  Record<
    IAutoMovieMotionFixture.IConveyorProps["kind"],
    readonly IAutoMovieMotionTravelBand.IRating[]
  >
> = {
  escalator: [
    { incline: 30, speed: 0.75 },
    { incline: 35, speed: 0.5 },
  ],
  walkway: [{ incline: 12, speed: 0.75 }],
};
