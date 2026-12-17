import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Compare source travel in metres over the actual interval in seconds. */
export function withinPlantSpeed(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
  duration: number,
  speed: number,
): boolean {
  return duration > 0 &&
    AutoMovieCoreVector3.distance(start, end) <= speed * duration;
}
