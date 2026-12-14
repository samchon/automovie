import type { IAutoMovieVector3 } from "@automovie/interface";

/** Solved world launch velocity and flight time to strike the requested target. */
export interface IArcheryFlightAimResult {
  /** World launch velocity (including any `carrierVelocity`), metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** Flight time from release to target impact, seconds. */
  readonly time: number;
}
