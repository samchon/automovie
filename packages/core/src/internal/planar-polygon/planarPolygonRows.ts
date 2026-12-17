// After IHMC Robotics, PolygonWiggler.convertToInequalityConstraints l.287-420.
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { IPlanarPolygonPointRow } from "./IPlanarPolygonPointRow";

/**
 * Build the rows `A p <= b` that hold a point inside a clockwise polygon.
 *
 * One left-normal row per edge for three or more vertices; a segment's line
 * and two end caps kept `inside` metres in, or its midpoint's box when it is
 * no longer than twice `inside`; four bounds for one vertex.
 */
export function planarPolygonRows(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  inside: number = 0,
): AutoMovieCorePhysicalPlanarPolygon.IRowsResultItem[] {
  function point(x: number, y: number): IPlanarPolygonPointRow[] {
    return [
      { a: [1, 0], b: x },
      { a: [0, 1], b: y },
      { a: [-1, 0], b: -x },
      { a: [0, -1], b: -y },
    ];
  }
  if (polygon.length === 1) return point(polygon[0]!.x, polygon[0]!.y);
  if (polygon.length === 2) {
    const first: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[0]!;
    const second: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[1]!;
    if (Math.hypot(second.x - first.x, second.y - first.y) <= 2 * inside)
      return point((first.x + second.x) / 2, (first.y + second.y) / 2);
    const vx: number = second.x - first.x;
    const vy: number = second.y - first.y;
    const line: number = first.y * vx - first.x * vy;
    return [
      { a: [-vy, vx], b: line },
      { a: [vy, -vx], b: -line },
      { a: [-vx, -vy], b: -inside - first.x * vx - first.y * vy },
      { a: [vx, vy], b: -inside + second.x * vx + second.y * vy },
    ];
  }
  return polygon.map(
    (
      first: AutoMovieCorePhysicalPlanarPolygon.IPoint,
      i: number,
    ): AutoMovieCorePhysicalPlanarPolygon.IRowsResultItem => {
      const second: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[(i + 1) % polygon.length]!;
      const norm: number = Math.hypot(second.x - first.x, second.y - first.y);
      const x: number = (second.x - first.x) / norm;
      const y: number = (second.y - first.y) / norm;
      return { a: [-y, x], b: first.y * x - first.x * y };
    },
  );
}
