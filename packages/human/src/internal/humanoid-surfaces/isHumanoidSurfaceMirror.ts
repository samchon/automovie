import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanoidSurfaces } from "@automovie/interface";

import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";

/**
 * Whether a left frame is the mirrored right one but for rounding.
 *
 * The normal does not count. On an edge of a collider rounding alone picks the
 * face it is read from.
 */
export function isHumanoidSurfaceMirror(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  mirror: IAutoMovieHumanoidSurfaces.IFrame,
): boolean {
  return (
    AutoMovieGeometryVector3.distance(frame.point, mirror.point) <= SURFACE_BOUNDARY &&
    (frame.forward === undefined ||
      mirror.forward === undefined ||
      AutoMovieGeometryVector3.distance(frame.forward, mirror.forward) <= SURFACE_BOUNDARY)
  );
}
