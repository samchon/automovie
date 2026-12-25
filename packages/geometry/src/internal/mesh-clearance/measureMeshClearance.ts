import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieMeasureMeshClearance,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasureMeshClearanceResultItem } from "./IMeasureMeshClearanceResultItem";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";
import { depthAxes } from "./depthAxes";
import { triangleTree } from "./triangleTree";
import { triangles } from "./triangles";

export function measureMeshClearance(
  front: IAutoMovieMesh,
  back: IAutoMovieMesh,
  axis: AutoMovieMeshDepthAxis,
  visit?: (witness: IAutoMovieMeshClearanceWitness) => void,
): IAutoMovieMeasureMeshClearance.IResult {
  const axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
    depthAxes(axis);
  const fronts: IProjectedClearanceTriangle[] = triangles(front, axes);
  const backs: IProjectedClearanceTriangle[] = triangles(back, axes);
  // A hierarchy rejects disjoint projected regions before polygon clipping.
  // Touching bounds survive: an edge or point can own the minimum depth.
  const activeBacks: IProjectedClearanceTriangle[] = [];
  for (let i: number = 0; i < backs.length; ++i) {
    const t: IProjectedClearanceTriangle = backs[i]!;
    if (t.area !== 0) activeBacks.push(t);
  }
  const tree: ITriangleTree | null = triangleTree(activeBacks);
  const result: IMeasureMeshClearanceResultItem[] = [];
  if (tree === null) return result;

  // Call-local iterative BVH stack and Sutherland-Hodgman ping-pong buffers
  // (max 6 vertices for triangle-vs-triangle clip -> 16 doubles with headroom).
  const stack: ITriangleTree[] = [];
  const bufA: Float64Array = new Float64Array(16);
  const bufB: Float64Array = new Float64Array(16);

  for (let triangle: number = 0; triangle < fronts.length; ++triangle) {
    const a: IProjectedClearanceTriangle = fronts[triangle]!;
    if (a.area === 0) continue;
    const ab: number[] = a.bounds;
    const aMinX: number = ab[0]!;
    const aMinY: number = ab[1]!;
    const aMaxX: number = ab[2]!;
    const aMaxY: number = ab[3]!;
    const tb: number[] = tree.bounds;
    if (
      tb[0]! > aMaxX ||
      tb[2]! < aMinX ||
      tb[1]! > aMaxY ||
      tb[3]! < aMinY
    )
      continue;

    const ap0: number[] = a.points[0]!;
    const ap1: number[] = a.points[1]!;
    const ap2: number[] = a.points[2]!;
    const a0x: number = ap0[0]!;
    const a0y: number = ap0[1]!;
    const a0z: number = ap0[2]!;
    const a1x: number = ap1[0]!;
    const a1y: number = ap1[1]!;
    const a1z: number = ap1[2]!;
    const a2x: number = ap2[0]!;
    const a2y: number = ap2[1]!;
    const a2z: number = ap2[2]!;
    const aArea: number = a.area;

    let minimum: number = Infinity;
    let top: number = 0;
    stack[top++] = tree;
    while (top > 0) {
      const node: ITriangleTree = stack[--top]!;
      if (node.type === "leaf") {
        const list: IProjectedClearanceTriangle[] = node.triangles;
        for (let bi: number = 0; bi < list.length; ++bi) {
          const b: IProjectedClearanceTriangle = list[bi]!;
          const bb: number[] = b.bounds;
          if (
            bb[0]! > aMaxX ||
            bb[2]! < aMinX ||
            bb[1]! > aMaxY ||
            bb[3]! < aMinY
          )
            continue;
          const clippedCount: number = clipTrianglePair(a, b, bufA, bufB);
          if (clippedCount === 0) continue;
          const bp0: number[] = b.points[0]!;
          const bp1: number[] = b.points[1]!;
          const bp2: number[] = b.points[2]!;
          const b0x: number = bp0[0]!;
          const b0y: number = bp0[1]!;
          const b0z: number = bp0[2]!;
          const b1x: number = bp1[0]!;
          const b1y: number = bp1[1]!;
          const b1z: number = bp1[2]!;
          const b2x: number = bp2[0]!;
          const b2y: number = bp2[1]!;
          const b2z: number = bp2[2]!;
          const bArea: number = b.area;
          for (let ci: number = 0; ci < clippedCount; ++ci) {
            const px: number = bufB[2 * ci]!;
            const py: number = bufB[2 * ci + 1]!;
            const betaA: number =
              ((px - a0x) * (a2y - a0y) - (py - a0y) * (a2x - a0x)) / aArea;
            const gammaA: number =
              ((a1x - a0x) * (py - a0y) - (a1y - a0y) * (px - a0x)) / aArea;
            const alphaA: number = 1 - betaA - gammaA;
            const upper: number = a0z * alphaA + a1z * betaA + a2z * gammaA;

            const betaB: number =
              ((px - b0x) * (b2y - b0y) - (py - b0y) * (b2x - b0x)) / bArea;
            const gammaB: number =
              ((b1x - b0x) * (py - b0y) - (b1y - b0y) * (px - b0x)) / bArea;
            const alphaB: number = 1 - betaB - gammaB;
            const lower: number = b0z * alphaB + b1z * betaB + b2z * gammaB;
            const gap: number = upper - lower;
            // Interpolated depths of finite corners and their gap can overflow.
            if (
              upper === Infinity ||
              upper === -Infinity ||
              lower === Infinity ||
              lower === -Infinity ||
              gap === Infinity ||
              gap === -Infinity
            )
              throw new Error("Mesh clearance arithmetic must remain finite.");
            if (gap < minimum) minimum = gap;
            if (visit !== undefined) {
              visit({
                triangle,
                backTriangle: b.ordinal,
                vertices: [...a.vertices],
                weights: [alphaA, betaA, gammaA],
                gap,
              });
            }
          }
        }
      } else {
        const children: ITriangleTree[] = node.children;
        for (let ci: number = children.length - 1; ci >= 0; --ci) {
          const child: ITriangleTree = children[ci]!;
          const cb: number[] = child.bounds;
          if (
            cb[0]! <= aMaxX &&
            cb[2]! >= aMinX &&
            cb[1]! <= aMaxY &&
            cb[3]! >= aMinY
          )
            stack[top++] = child;
        }
      }
    }
    if (minimum !== Infinity) result.push({ triangle, minimum });
  }
  return result;
}

/**
 * Clip front triangle `a` against back triangle `b` into flat ping-pong
 * buffers `bufA`/`bufB` (capacity >= 14 doubles), returning the surviving
 * vertex count and writing surviving `[x, y]` pairs into `bufB` (since 3
 * Sutherland-Hodgman passes swap `src`/`dst` three times).
 */
function clipTrianglePair(
  a: IProjectedClearanceTriangle,
  b: IProjectedClearanceTriangle,
  bufA: Float64Array,
  bufB: Float64Array,
): number {
  const ap0: number[] = a.points[0]!;
  const ap1: number[] = a.points[1]!;
  const ap2: number[] = a.points[2]!;
  bufA[0] = ap0[0]!;
  bufA[1] = ap0[1]!;
  bufA[2] = ap1[0]!;
  bufA[3] = ap1[1]!;
  bufA[4] = ap2[0]!;
  bufA[5] = ap2[1]!;

  const sign: number = Math.sign(b.area);
  const bp0: number[] = b.points[0]!;
  const bp1: number[] = b.points[1]!;
  const bp2: number[] = b.points[2]!;
  const ax0: number = bp0[0]!;
  const ay0: number = bp0[1]!;
  const ax1: number = bp1[0]!;
  const ay1: number = bp1[1]!;
  const ax2: number = bp2[0]!;
  const ay2: number = bp2[1]!;

  let count: number = 3;
  let src: Float64Array = bufA;
  let dst: Float64Array = bufB;
  for (let edge: number = 0; edge < 3; ++edge) {
    if (count === 0) return 0;
    const ax: number = edge === 0 ? ax0 : edge === 1 ? ax1 : ax2;
    const ay: number = edge === 0 ? ay0 : edge === 1 ? ay1 : ay2;
    const bx: number = edge === 0 ? ax1 : edge === 1 ? ax2 : ax0;
    const by: number = edge === 0 ? ay1 : edge === 1 ? ay2 : ay0;
    const edx: number = bx - ax;
    const edy: number = by - ay;
    let outCount: number = 0;
    let prevX: number = src[2 * (count - 1)]!;
    let prevY: number = src[2 * (count - 1) + 1]!;
    let fromDist: number = sign * (edx * (prevY - ay) - edy * (prevX - ax));
    if (fromDist === Infinity || fromDist === -Infinity)
      throw new Error("Mesh clearance clipping must remain finite.");
    for (let i: number = 0; i < count; ++i) {
      const currX: number = src[2 * i]!;
      const currY: number = src[2 * i + 1]!;
      const toDist: number = sign * (edx * (currY - ay) - edy * (currX - ax));
      if (toDist === Infinity || toDist === -Infinity)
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
  return count;
}
