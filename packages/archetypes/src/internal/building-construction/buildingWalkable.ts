import {
  AutoMovieEnginePlanarGeometry,
  AutoMovieEnginePlanarRegion,
} from "@automovie/engine";
import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import type { IBuildingWalkableResult } from "./IBuildingWalkableResult";
import { insetBuildingRing } from "./insetBuildingRing";

/**
 * Keep walking support inside the inner faces of the plan's walls.
 *
 * The slab geometry remains unchanged. Its already planned flight apertures
 * keep their exact shapes, while every original wall ring moves inward into the
 * room by half the wall thickness.
 */
export function buildingWalkable(
  walls: readonly IAutoMovieProfilePoint[][],
  slab: readonly IAutoMovieProfilePoint[][],
  anchor: IAutoMovieProfilePoint,
  setback: number,
  path: string,
): IBuildingWalkableResult {
  const physical: IAutoMovieProfilePoint[][] = walls.map(
    (ring: IAutoMovieProfilePoint[]): IAutoMovieProfilePoint[] =>
      insetBuildingRing(ring, setback, path),
  );
  const outer: IAutoMovieProfilePoint[] = physical[0]!;
  const holes: IAutoMovieProfilePoint[][] = [
    ...physical.slice(1),
    ...slab.slice(walls.length),
  ];
  if (
    !AutoMovieEnginePlanarGeometry.polygonInside(outer, walls[0]!) ||
    walls
      .slice(1)
      .some(
        (hole: IAutoMovieProfilePoint[], index: number): boolean =>
          !AutoMovieEnginePlanarGeometry.polygonInside(
            hole,
            physical[index + 1]!,
          ),
      )
  )
    throw new Error(`${path} cannot retain a usable floor between its walls`);
  let region: IAutoMovieRegionTriangulation;
  try {
    region = AutoMovieEnginePlanarRegion.triangulate({ outer, holes });
  } catch (error) {
    throw new Error(
      `${path} has no usable wall setback: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (
    AutoMovieEnginePlanarGeometry.pointInPolygon(anchor, outer) &&
    !holes.some((hole: IAutoMovieProfilePoint[]): boolean =>
      AutoMovieEnginePlanarGeometry.pointInPolygon(anchor, hole),
    )
  )
    return { rings: [outer, ...holes], anchor };
  const a: IAutoMovieProfilePoint = region.points[region.triangles[0]!]!;
  const b: IAutoMovieProfilePoint = region.points[region.triangles[1]!]!;
  const c: IAutoMovieProfilePoint = region.points[region.triangles[2]!]!;
  return {
    rings: [outer, ...holes],
    anchor: {
      x: a.x + (b.x + c.x - 2 * a.x) / 3,
      y: a.y + (b.y + c.y - 2 * a.y) / 3,
    },
  };
}
