import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";
import { PARALLEL } from "./PARALLEL";
import { pointAxis } from "./pointAxis";

/**
 * Read the angle in space between an axis of the first frame and one of the second, or its first or
 * second rate, in radians.
 *
 * @param bend The second rates, for the second rate alone.
 * @returns `null` for a rate where the axes are parallel, where there is none.
 */
export function readAngle(
  { axes, axesRate }: ITrackEnd,
  bend: ITrackBend | null,
  axisA: IAutoMovieVector3,
  axisB: IAutoMovieVector3,
  order: 0 | 1 | 2,
): number | null {
  const { cross, dot, length } = AutoMovieGeometryVector3;
  const along: IAutoMovieVector3 = pointAxis(axes, axisB);
  const [sine, cosine]: readonly [number, number] = [
    length(cross(axisA, along)),
    dot(axisA, along),
  ];
  if (order === 0) return AutoMovieGeometryMath.atan2(sine, cosine);
  if (sine <= PARALLEL) return null;
  const rate: number = -dot(axisA, pointAxis(axesRate, axisB)) / sine;
  if (order === 1) return rate;
  // u'' = (-a . d'' - cos u u'^2) / sin u
  return (-dot(axisA, pointAxis(bend!.axes, axisB)) - cosine * rate * rate) /
    sine;
}
