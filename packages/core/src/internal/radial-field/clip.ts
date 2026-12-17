import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { Point } from "./Point";

/*
 * Sutherland-Hodgman clipping against one nearest-site half-plane.
 */
export function clip(
  polygon: Point[],
  normal: Point,
  constant: number,
): Point[] {
  const result: Point[] = [];
  for (let i: number = 0; i < polygon.length; ++i) {
    const a: Point = polygon[i]!;
    const b: Point = polygon[(i + 1) % polygon.length]!;
    const da: number = normal[0] * a[0] + normal[1] * a[1] - constant;
    const db: number = normal[0] * b[0] + normal[1] * b[1] - constant;
    // Detects overflow of this code's own signed distances, not an invalid
    // input.
    if (
      overflowsBinary64(da) ||
      overflowsBinary64(db)
    )
      throw new Error("Radial site clipping exceeds finite arithmetic");
    if (da <= 0) result.push(a);
    if ((da < 0 && db > 0) || (db < 0 && da > 0)) {
      // Scaling opposite signed distances first keeps their sum representable.
      const scale: number = Math.max(Math.abs(da), Math.abs(db));
      const left: number = Math.abs(da) / scale;
      const t: number = left / (left + Math.abs(db) / scale);
      const point: Point = [
        (1 - t) * a[0] + t * b[0],
        (1 - t) * a[1] + t * b[1],
      ];
      // Detects overflow of this code's own crossing, not an invalid input.
      if (
        overflowsBinary64(point[0]) ||
        overflowsBinary64(point[1])
      )
        throw new Error("Radial site clipping exceeds finite arithmetic");
      result.push(point);
    }
  }
  return result;
}
