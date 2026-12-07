import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";
import { visitBuiltRouteFloorGridCells } from "./visitBuiltRouteFloorGridCells";

/**
 * Does every edge near segment a-b, within the floor's radius, pass the
 * test? Each edge is tested once, in cell order from `a` toward `b`, and the
 * first failure ends the walk.
 */
export function allNearbyBuiltRouteFloorEdges(
  floor: IBuiltRouteFloor,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  test: (edge: IBuiltRouteFloorEdge) => boolean,
): boolean {
  const grid: IBuiltRouteFloorGrid = floor.grid;
  const stamp: number = ++grid.stamp;
  return visitBuiltRouteFloorGridCells(
    grid,
    a,
    b,
    floor.radius,
    (cell: number): boolean => {
      for (const index of grid.cells[cell]!) {
        if (grid.marks[index] === stamp) continue;
        grid.marks[index] = stamp;
        if (!test(floor.edges[index]!)) return false;
      }
      return true;
    },
  );
}
