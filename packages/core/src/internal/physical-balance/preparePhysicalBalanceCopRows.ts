import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { planarPolygonRows } from "../planar-polygon/planarPolygonRows";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";

export function preparePhysicalBalanceCopRows(
  safeDistance: number,
): (
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  feedForwardCop: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysics.ISolveDenseActiveSetRow[] {
  return (
    support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
    feedForwardCop: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysics.ISolveDenseActiveSetRow[] => {
    const hull: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      support,
    );
    if (hull.length === 0) return [];
    return planarPolygonRows(shrinkPlanarPolygon(hull, safeDistance)).map(
      (row: {
        a: [number, number];
        b: number;
      }): AutoMovieCorePhysics.ISolveDenseActiveSetRow => ({
        a: [row.a[0], row.a[1], 0, 0],
        b:
          row.b -
          row.a[0] * feedForwardCop.x -
          row.a[1] * feedForwardCop.y,
      }),
    );
  };
}
