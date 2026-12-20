import {
  AutoMovieGeometryIndexBytes,
  AutoMovieGeometryNormalBytes,
  AutoMovieGeometryPositionBytes,
  AutoMovieGeometryUvBytes,
} from "@automovie/geometry";
import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

/**
 * Device bytes one instanced prototype's own buffers occupy.
 */
export function measurePrototypeBytes(
  cost: IAutoMovieRenderPrototypeCost,
): number {
  return (
    cost.vertices *
      (AutoMovieGeometryPositionBytes +
        AutoMovieGeometryNormalBytes +
        AutoMovieGeometryUvBytes) +
    cost.triangles * 3 * AutoMovieGeometryIndexBytes
  );
}
