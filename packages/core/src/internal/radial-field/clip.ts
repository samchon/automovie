import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieGeometryPlanarAreaOperations as SharedPlanarArea } from "@automovie/geometry";
const clipPlanarPolygonEdge = SharedPlanarArea.clipPlanarPolygonEdge;
import type { Point } from "./Point";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/*
 * Clip a cell to the half-plane `normal . p <= constant` nearest its site.
 */
export function clip(
  polygon: Point[],
  normal: Point,
  constant: number,
): Point[] {
  return clipPlanarPolygonEdge(
    polygon,
    (point: Point): number => {
      const distance: number =
        constant - (normal[0] * point[0] + normal[1] * point[1]);
      // Detects overflow of this code's own signed distances, not an invalid
      // input.
      if (overflowsBinary64(distance))
        throw new Error("Radial site clipping exceeds finite arithmetic");
      return distance;
    },
    0,
    (a: Point, b: Point, da: number, db: number): Point | undefined => {
      // A vertex on the line is kept itself.
      if (da === 0 || db === 0) return undefined;
      // Scaling opposite signed distances first keeps their sum representable.
      const scale: number = Math.max(Math.abs(da), Math.abs(db));
      const left: number = Math.abs(da) / scale;
      const t: number = left / (left + Math.abs(db) / scale);
      const point: Point = [
        (1 - t) * a[0] + t * b[0],
        (1 - t) * a[1] + t * b[1],
      ];
      // Detects overflow of this code's own crossing, not an invalid input.
      if (overflowsBinary64(point[0]) || overflowsBinary64(point[1]))
        throw new Error("Radial site clipping exceeds finite arithmetic");
      return point;
    },
  );
}
