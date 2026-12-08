import type { IQuadrupedHoofTrackCross } from "./IQuadrupedHoofTrackCross";

/**
 * Read a stance's crossover from its landing and release seconds, its signed
 * travel and its end.
 */
export type QuadrupedHoofTrackCrossing = (
  start: number,
  end: number,
  travel: number,
  fore: boolean,
) => IQuadrupedHoofTrackCross | undefined;
