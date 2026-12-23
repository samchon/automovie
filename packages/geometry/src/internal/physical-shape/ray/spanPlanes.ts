import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../vectors/vector3/dot";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

/**
 * Intersect a line with the convex solid inside a set of planes, by clipping
 * the line at each plane (Cyrus and Beck 1978).
 *
 * @param planes Outward unit normals with their distances from the origin.
 */
export function spanPlanes(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  planes: readonly { normal: IAutoMovieVector3; offset: number }[],
): IPhysicalShapeRaySpan | undefined {
  let enter: number = -Infinity;
  let leave: number = Infinity;
  let normal: IAutoMovieVector3 | undefined;
  for (const plane of planes) {
    const rate: number = dot(plane.normal, along);
    const room: number = plane.offset - dot(plane.normal, from);
    if (rate === 0) {
      if (room < 0) return undefined;
    } else if (rate > 0) leave = Math.min(leave, room / rate);
    else if (room / rate > enter) {
      enter = room / rate;
      normal = plane.normal;
    }
    if (enter > leave) return undefined;
  }
  return normal === undefined ? undefined : { enter, leave, normal };
}
