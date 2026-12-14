import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";

/**
 * Prepare one surface's height rule independently of its footprint.
 * Heightfield reads interpolate between samples and clamp beyond the
 * lattice.
 */
export function prepareWorldSurfaceHeight(
  surface: IAutoMovieWorldSurface,
): (point: IAutoMovieGroundQueryPoint) => number {
  const height: (x: number, z: number) => number =
    prepareSurfaceGround(surface);
  return (point: IAutoMovieGroundQueryPoint): number =>
    height(point.x, point.z);
}
