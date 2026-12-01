import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** A throw read by seconds since the break. */
export interface IHumanForceExchangeThrow {
  release: number;
  land: number;
  posture(seconds: number): IAutoMovieMotionHumanPosture;
}
