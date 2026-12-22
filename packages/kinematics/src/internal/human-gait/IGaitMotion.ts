import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitRoot } from "./IGaitRoot";

/** The root's reference at one instant with its rates. */
export interface IGaitMotion extends IGaitRoot {
  /** Metres per second, in the plan's frame. */
  velocity: IAutoMovieVector3;

  /** Degrees per second about +Y. */
  turning: number;
}
