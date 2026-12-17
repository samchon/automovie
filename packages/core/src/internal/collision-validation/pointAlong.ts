import { IAutoMovieVector3 } from "@automovie/interface";

import type { ISweepSample } from "./ISweepSample";
import { blend } from "./blend";

/**
 * Read the rounded position of the same axis point whose distance was bounded.
 */
export function pointAlong(
  segment: ISweepSample["first"],
  at: number,
): IAutoMovieVector3 {
  const [first, second]: [IAutoMovieVector3, IAutoMovieVector3] = [
    segment[0].value,
    segment[1].value,
  ];
  return {
    x: blend(first.x, second.x, at),
    y: blend(first.y, second.y, at),
    z: blend(first.z, second.z, at),
  };
}
