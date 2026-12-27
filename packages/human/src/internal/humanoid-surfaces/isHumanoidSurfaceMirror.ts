import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";

/**
 * Whether a left frame is the mirrored right one but for rounding.
 *
 * The normal does not count. On an edge of a collider rounding alone picks the
 * face it is read from.
 */
export function isHumanoidSurfaceMirror(
  frame: IHumanoidSurfaceFrame,
  mirror: IHumanoidSurfaceFrame,
): boolean {
  return AutoMovieGeometryVector3.distance(frame.point, mirror.point) <=
    SURFACE_BOUNDARY;
}
