import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { planarPolygonRows } from "../planar-polygon/planarPolygonRows";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";

export function preparePhysicalBalanceCopRows(
  safeDistance: number,
): (
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  feedForwardCop: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  return (
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    feedForwardCop: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] => {
    const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      support,
    );
    if (hull.length === 0) return [];
    return planarPolygonRows(shrinkPlanarPolygon(hull, safeDistance)).map(
      (row: {
        a: [number, number];
        b: number;
      }): AutoMovieEnginePhysics.ISolveDenseActiveSetRow => ({
        a: [row.a[0], row.a[1], 0, 0],
        b:
          row.b -
          row.a[0] * feedForwardCop.x -
          row.a[1] * feedForwardCop.y,
      }),
    );
  };
}
