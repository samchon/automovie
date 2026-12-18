import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightRelease } from "./IFlightRelease";

/** A flight without turns, planned from its release to its landing. */
export interface IFlightPlan {
  /** What the flight starts from. */
  release: IFlightRelease;

  /** Gravity's downward acceleration, m/s². */
  gravity: number;

  /** Seconds from the release until the landing part meets its plane. */
  seconds: number;

  /** Seconds from the release to the apex, when it lies inside the flight. */
  apex?: number;

  /** The root less the landing part, world metres, held through the flight. */
  offset: IAutoMovieVector3;

  /** The height of the landing plane met at `seconds`, world metres. */
  plane: number;
}
