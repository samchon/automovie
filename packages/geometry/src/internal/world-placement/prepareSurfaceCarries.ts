import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { segmentsCross } from "../planar-outline/segmentsCross";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { prepareWorldSurfaceHeight } from "../world-surface-height/prepareWorldSurfaceHeight";

/**
 * Prepare whether a surface carries the whole footprint of a box: its four
 * corners lie on the surface at the lowest height of the box, and no notch of
 * the outline cuts into the footprint.
 */
export function prepareSurfaceCarries(
  surface: IAutoMovieWorldSurface,
  tolerance: number,
): (bounds: IAutoMovieWorldBounds) => boolean {
  const contains: (point: IAutoMovieGroundQueryPoint) => boolean =
    prepareSurfaceContainsPoint(surface.polygon);
  const height: (point: IAutoMovieGroundQueryPoint) => number =
    prepareWorldSurfaceHeight(surface);
  const outline: readonly IAutoMovieVector2[] = surface.polygon.map(planar);
  return ({ min, max }: IAutoMovieWorldBounds): boolean => {
    const footprint: readonly IAutoMovieGroundQueryPoint[] = [
      { x: min.x, z: min.z },
      { x: max.x, z: min.z },
      { x: max.x, z: max.z },
      { x: min.x, z: max.z },
    ];
    if (
      footprint.some(
        (point) =>
          !contains(point) || Math.abs(height(point) - min.y) > tolerance,
      )
    )
      return false;

    // Four carried corners do not suffice for a concave outline. A simple
    // outline has no holes, so its notch either puts a vertex inside the
    // footprint or crosses one of its edges.
    if (
      outline.some(
        ({ x, y }) => x > min.x && x < max.x && y > min.z && y < max.z,
      )
    )
      return false;
    const corners: readonly IAutoMovieVector2[] = footprint.map(planar);
    return !corners.some((corner, index) =>
      outline.some((vertex, at) =>
        segmentsCross(
          corner,
          corners[(index + 1) % corners.length]!,
          vertex,
          outline[(at + 1) % outline.length]!,
        ),
      ),
    );
  };
}

/* World X and Z as the two coordinates of a plane. */
function planar(point: IAutoMovieGroundQueryPoint): IAutoMovieVector2 {
  return { x: point.x, y: point.z };
}
