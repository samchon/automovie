import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFloorBearing } from "./IFloorBearing";

/** One part that bears over neighbouring stages. */
export interface IFloorWindow {
  bearing: IFloorBearing;
  start: number;
  end: number;

  /** The second at which the part stops keeping its place. After it the body turns over the part until `end`. */
  kept: number;

  /** The stage at which it lands. */
  stage: number;

  /** The world place that touches, on the floor. */
  place: IAutoMovieVector3;
}
