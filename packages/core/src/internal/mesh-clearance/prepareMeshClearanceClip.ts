import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieGeometryPlanarAreaOperations as SharedPlanarArea } from "@automovie/geometry";
const clipPlanarPolygonEdge = SharedPlanarArea.clipPlanarPolygonEdge;
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const orient2d = AutoMovieGeometryMath.orient2d;

/*
 * Sutherland-Hodgman clipping of a projected polygon against one triangle,
 * keeping the inclusive inside so touching boundaries survive.
 */
export function prepareMeshClearanceClip(
  triangle: IProjectedClearanceTriangle,
): (points: number[][]) => number[][] {
  const sign: number = Math.sign(triangle.area);
  const distances: ((point: number[]) => number)[] = triangle.points.map(
    (a: number[], edge: number): ((point: number[]) => number) => {
      const b: number[] = triangle.points[(edge + 1) % 3]!;
      return (point: number[]): number => {
        const distance: number =
          sign * orient2d(a, b, point);
        if (overflowsBinary64(distance))
          throw new Error("Mesh clearance clipping must remain finite.");
        return distance;
      };
    },
  );
  function intersect(
    previous: number[],
    current: number[],
    dp: number,
    dc: number,
  ): number[] {
    // Normalize before dividing so opposite finite signs cannot overflow dp-dc.
    const scale: number = Math.max(Math.abs(dp), Math.abs(dc));
    const t: number = dp / scale / (dp / scale - dc / scale);
    return [
      previous[0]! * (1 - t) + current[0]! * t,
      previous[1]! * (1 - t) + current[1]! * t,
    ];
  }
  return (points: number[][]): number[][] => {
    let polygon: number[][] = points;
    for (const distance of distances)
      polygon = clipPlanarPolygonEdge(polygon, distance, 0, intersect);
    return polygon;
  };
}
