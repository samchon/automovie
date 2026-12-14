import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ROUND_DIRECTIONS } from "./ROUND_DIRECTIONS";

/**
 * A sphere's horizontal circle through its middle, read along
 * `ROUND_DIRECTIONS`, world metres.
 */
export function circlePoints(
  middle: IAutoMovieVector3,
  radius: number,
): IAutoMovieVector3[] {
  return ROUND_DIRECTIONS.map((axis: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      middle,
      AutoMovieCoreVector3.scale(axis, radius),
    ),
  );
}
