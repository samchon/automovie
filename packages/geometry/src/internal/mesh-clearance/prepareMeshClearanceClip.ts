import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

/*
 * Sutherland-Hodgman clipping of a projected polygon against one triangle,
 * keeping the inclusive inside so touching boundaries survive.
 */
export function prepareMeshClearanceClip(
  triangle: IProjectedClearanceTriangle,
): (points: number[][]) => number[][] {
  const sign: number = Math.sign(triangle.area);
  const p0: number[] = triangle.points[0]!;
  const p1: number[] = triangle.points[1]!;
  const p2: number[] = triangle.points[2]!;
  const ax0: number = p0[0]!;
  const ay0: number = p0[1]!;
  const ax1: number = p1[0]!;
  const ay1: number = p1[1]!;
  const ax2: number = p2[0]!;
  const ay2: number = p2[1]!;
  const dx0: number = ax1 - ax0;
  const dy0: number = ay1 - ay0;
  const dx1: number = ax2 - ax1;
  const dy1: number = ay2 - ay1;
  const dx2: number = ax0 - ax2;
  const dy2: number = ay0 - ay2;

  return (points: number[][]): number[][] => {
    let count: number = points.length;
    if (count === 0) return [];
    const cap: number = (count + 4) * 2;
    let src: Float64Array = new Float64Array(cap);
    let dst: Float64Array = new Float64Array(cap);
    for (let i: number = 0; i < count; ++i) {
      const pt: number[] = points[i]!;
      src[2 * i] = pt[0]!;
      src[2 * i + 1] = pt[1]!;
    }
    for (let edge: number = 0; edge < 3; ++edge) {
      if (count === 0) return [];
      const ax: number = edge === 0 ? ax0 : edge === 1 ? ax1 : ax2;
      const ay: number = edge === 0 ? ay0 : edge === 1 ? ay1 : ay2;
      const edx: number = edge === 0 ? dx0 : edge === 1 ? dx1 : dx2;
      const edy: number = edge === 0 ? dy0 : edge === 1 ? dy1 : dy2;
      let outCount: number = 0;
      let prevX: number = src[2 * (count - 1)]!;
      let prevY: number = src[2 * (count - 1) + 1]!;
      let fromDist: number = sign * (edx * (prevY - ay) - edy * (prevX - ax));
      if (overflowsBinary64(fromDist))
        throw new Error("Mesh clearance clipping must remain finite.");
      for (let i: number = 0; i < count; ++i) {
        const currX: number = src[2 * i]!;
        const currY: number = src[2 * i + 1]!;
        const toDist: number = sign * (edx * (currY - ay) - edy * (currX - ax));
        if (overflowsBinary64(toDist))
          throw new Error("Mesh clearance clipping must remain finite.");
        const inside: boolean = toDist >= 0;
        if (inside !== fromDist >= 0) {
          // Normalize before dividing so opposite finite signs cannot overflow dp-dc.
          const scale: number = Math.max(Math.abs(fromDist), Math.abs(toDist));
          const t: number =
            fromDist / scale / (fromDist / scale - toDist / scale);
          dst[2 * outCount] = prevX * (1 - t) + currX * t;
          dst[2 * outCount + 1] = prevY * (1 - t) + currY * t;
          outCount++;
        }
        if (inside) {
          dst[2 * outCount] = currX;
          dst[2 * outCount + 1] = currY;
          outCount++;
        }
        prevX = currX;
        prevY = currY;
        fromDist = toDist;
      }
      const swap: Float64Array = src;
      src = dst;
      dst = swap;
      count = outCount;
    }
    const out: number[][] = new Array<number[]>(count);
    for (let i: number = 0; i < count; ++i)
      out[i] = [src[2 * i]!, src[2 * i + 1]!];
    return out;
  };
}
