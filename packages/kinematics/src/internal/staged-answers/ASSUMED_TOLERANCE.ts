import type { IAutoMovieTolerance } from "@automovie/interface";

/**
 * What is taken where a staging or a request states no tolerance above 0: a millimetre, the angle
 * by which a point at 0.6 m from its joint moves as far, and a millisecond.
 */
export const ASSUMED_TOLERANCE: Readonly<Pick<IAutoMovieTolerance, "distance" | "angle" | "time">> = {
  distance: 0.001,
  angle: 0.1,
  time: 0.001,
};
