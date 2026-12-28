import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieMeasureMeshClearance,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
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
    const a10x: number = a1x - a0x;
    const a10y: number = a1y - a0y;
    const a20x: number = a2x - a0x;
    const a20y: number = a2y - a0y;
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
          const b10x: number = b1x - b0x;
          const b10y: number = b1y - b0y;
          const b20x: number = b2x - b0x;
          const b20y: number = b2y - b0y;
          const bArea: number = b.area;
          for (let ci: number = 0; ci < clippedCount; ++ci) {
            const px: number = bufB[2 * ci]!;
            const py: number = bufB[2 * ci + 1]!;
            const paX: number = px - a0x;
            const paY: number = py - a0y;
            const bA1: number = paX * a20y;
            const bA2: number = paY * a20x;
            const gA1: number = a10x * paY;
            const gA2: number = a10y * paX;
            const betaA: number = (bA1 - bA2) / aArea;
            const gammaA: number = (gA1 - gA2) / aArea;
            const alphaA: number = 1 - betaA - gammaA;
            const u0: number = a0z * alphaA;
            const u1: number = a1z * betaA;
            const u2: number = a2z * gammaA;
            const u01: number = u0 + u1;
            const upper: number = u01 + u2;

            const pbX: number = px - b0x;
            const pbY: number = py - b0y;
            const bB1: number = pbX * b20y;
            const bB2: number = pbY * b20x;
            const gB1: number = b10x * pbY;
            const gB2: number = b10y * pbX;
            const betaB: number = (bB1 - bB2) / bArea;
            const gammaB: number = (gB1 - gB2) / bArea;
            const alphaB: number = 1 - betaB - gammaB;
            const l0: number = b0z * alphaB;
            const l1: number = b1z * betaB;
            const l2: number = b2z * gammaB;
            const l01: number = l0 + l1;
            const lower: number = l01 + l2;
            const gap: number = upper - lower;
            // Check intermediate terms and partial sums before opposite infinities can cancel to NaN.
            if (
              overflowsBinary64(paX) ||
              overflowsBinary64(paY) ||
              overflowsBinary64(bA1) ||
              overflowsBinary64(bA2) ||
              overflowsBinary64(gA1) ||
              overflowsBinary64(gA2) ||
              overflowsBinary64(betaA) ||
              overflowsBinary64(gammaA) ||
              overflowsBinary64(alphaA) ||
              overflowsBinary64(u0) ||
              overflowsBinary64(u1) ||
              overflowsBinary64(u2) ||
              overflowsBinary64(u01) ||
              overflowsBinary64(upper) ||
              overflowsBinary64(pbX) ||
              overflowsBinary64(pbY) ||
              overflowsBinary64(bB1) ||
              overflowsBinary64(bB2) ||
              overflowsBinary64(gB1) ||
              overflowsBinary64(gB2) ||
              overflowsBinary64(betaB) ||
              overflowsBinary64(gammaB) ||
              overflowsBinary64(alphaB) ||
              overflowsBinary64(l0) ||
              overflowsBinary64(l1) ||
              overflowsBinary64(l2) ||
              overflowsBinary64(l01) ||
              overflowsBinary64(lower) ||
              overflowsBinary64(gap)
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
    const prevDx: number = prevX - ax;
    const prevDy: number = prevY - ay;
    const prevP1: number = edx * prevDy;
    const prevP2: number = edy * prevDx;
    let fromDist: number = sign * (prevP1 - prevP2);
    // Check edge differences and cross-product terms before equal infinities cancel to NaN.
    if (
      overflowsBinary64(edx) ||
      overflowsBinary64(edy) ||
      overflowsBinary64(prevDx) ||
      overflowsBinary64(prevDy) ||
      overflowsBinary64(prevP1) ||
      overflowsBinary64(prevP2) ||
      overflowsBinary64(fromDist)
    )
      throw new Error("Mesh clearance clipping must remain finite.");
    const firstDist: number = fromDist;
    const lastIndex: number = count - 1;
    for (let i: number = 0; i < count; ++i) {
      const currX: number = src[2 * i]!;
      const currY: number = src[2 * i + 1]!;
      let toDist: number;
      if (i === lastIndex) {
        toDist = firstDist;
      } else {
        const currDx: number = currX - ax;
        const currDy: number = currY - ay;
        const currP1: number = edx * currDy;
        const currP2: number = edy * currDx;
        toDist = sign * (currP1 - currP2);
        // Check clipping differences and products before opposite infinities cancel to NaN.
        if (
          overflowsBinary64(currDx) ||
          overflowsBinary64(currDy) ||
          overflowsBinary64(currP1) ||
          overflowsBinary64(currP2) ||
          overflowsBinary64(toDist)
        )
          throw new Error("Mesh clearance clipping must remain finite.");
      }
      const inside: boolean = toDist >= 0;
      if (inside !== fromDist >= 0) {
        // Normalize before dividing so opposite finite signs cannot overflow dp-dc.
        const scale: number = Math.max(Math.abs(fromDist), Math.abs(toDist));
        const normFrom: number = fromDist / scale;
        const t: number = normFrom / (normFrom - toDist / scale);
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
