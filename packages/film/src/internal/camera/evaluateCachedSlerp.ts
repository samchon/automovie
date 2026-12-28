import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ICachedSlerp } from "./ICachedSlerp";

/** Evaluate a prepared shortest-arc cubic-corrected NLERP at `ratio` with zero trig. */
export function evaluateCachedSlerp(
  entry: ICachedSlerp,
  ratio: number,
): IAutoMovieQuaternion {
  const tp: number =
    ratio + entry.k * ratio * (1 - ratio) * (1 - 2 * ratio);
  return AutoMovieGeometryQuaternion.normalize({
    x: entry.lrx + (entry.x - entry.lrx) * tp,
    y: entry.lry + (entry.y - entry.lry) * tp,
    z: entry.lrz + (entry.z - entry.lrz) * tp,
    w: entry.lrw + (entry.w - entry.lrw) * tp,
  });
}
