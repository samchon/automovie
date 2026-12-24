import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICoverSide } from "./ICoverSide";

/**
 * Make a side of a flat round face.
 *
 * @param normal Unit direction square to it.
 */
export function layDiscSide(
  centre: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  radius: number,
): ICoverSide {
  return {
    parts: [
      (point) => {
        const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          point,
          centre,
        );
        const beside: number = AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.cross(way, normal),
        );
        return AutoMovieGeometryMath.hypot(
          AutoMovieGeometryVector3.dot(way, normal),
          Math.max(beside - radius, 0),
        );
      },
    ],
    sunk: null,
    above: null,
  };
}
