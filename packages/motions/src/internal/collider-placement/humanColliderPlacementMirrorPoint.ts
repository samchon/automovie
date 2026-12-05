import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The same fresh median-plane point reflection serves every neutral row.
 */
export function humanColliderPlacementMirrorPoint(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -point.x, y: point.y, z: point.z };
}
