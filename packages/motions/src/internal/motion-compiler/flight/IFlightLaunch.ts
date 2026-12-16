import type { AutoMovieCoreMotionBallistic } from "@automovie/core";

/** A prepared ball leg retaining the authored closing film instant. */
export interface IFlightLaunch extends AutoMovieCoreMotionBallistic.IFlightLeg {
  /** Adding the elapsed duration back to the release can lose this instant. */
  readonly closing: number;
}
