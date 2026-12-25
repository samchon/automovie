import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Merge counter-clockwise triangulation triangles into maximal simple convex
 * polygons by Hertel-Mehlhorn diagonal removal.
 *
 * Each interior diagonal is removed when both junction corners remain convex
 * and the two polygons share no other vertex, preserving exact region coverage
 * without creating holes or self-touching loops. Corners incident to another
 * interior edge require strict convexity beyond `weldDistance` so subsequent
 * collinear-vertex stripping in `prismCell` never introduces a T-junction
 * against an adjacent prism face.
 */
export function mergeConvexPolygons(
  points: readonly IAutoMovieVector2[],
  triangles: readonly number[],
): IAutoMovieVector2[][] {
  const triCount: number = triangles.length / 3;
  if (triCount === 0) return [];
  const pointCount: number = points.length;
  // Require safe integer edge keys `u * pointCount + v` (< 2^53).
  if (triCount === 1 || pointCount > 67108864) {
    const out: IAutoMovieVector2[][] = new Array<IAutoMovieVector2[]>(triCount);
    for (let t: number = 0; t < triCount; ++t) {
      const o: number = 3 * t;
      out[t] = [
        points[triangles[o]!]!,
        points[triangles[o + 1]!]!,
        points[triangles[o + 2]!]!,
      ];
    }
    return out;
  }

  const polys: (number[] | null)[] = new Array<number[] | null>(triCount);
  const owner: Map<number, number> = new Map<number, number>();
  const diagonals: number[] = [];

  for (let t: number = 0; t < triCount; ++t) {
    const o: number = 3 * t;
    const a: number = triangles[o]!;
    const b: number = triangles[o + 1]!;
    const c: number = triangles[o + 2]!;
    polys[t] = [a, b, c];
    if (
      a === b ||
      b === c ||
      c === a ||
      orient2d(
        points[a]!.x,
        points[a]!.y,
        points[b]!.x,
        points[b]!.y,
        points[c]!.x,
        points[c]!.y,
      ) <= 0
    )
      continue;
    registerEdge(a, b, t);
    registerEdge(b, c, t);
    registerEdge(c, a, t);
  }

  let reach: number = 0;
  for (let i: number = 0; i < pointCount; ++i) {
    const p: IAutoMovieVector2 = points[i]!;
    reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  }
  const interiorClearance: number = 4 * weldDistance(reach);

  const vMark: Int32Array = new Int32Array(pointCount);
  let stamp: number = 0;
  let queue: number[] = diagonals;

  // Two passes catch quad-to-quad merges that become convex after inner
  // triangle diagonals merge on the first pass.
  for (let pass: number = 0; pass < 2 && queue.length > 0; ++pass) {
    const retry: number[] = [];
    let mergedAny: boolean = false;
    for (let d: number = 0; d < queue.length; d += 2) {
      const u: number = queue[d]!;
      const v: number = queue[d + 1]!;
      const keyUV: number = u * pointCount + v;
      const keyVU: number = v * pointCount + u;
      const polyA: number | undefined = owner.get(keyUV);
      const polyB: number | undefined = owner.get(keyVU);
      if (polyA === undefined || polyB === undefined || polyA === polyB)
        continue;
      const loopA: number[] = polys[polyA]!;
      const loopB: number[] = polys[polyB]!;
      const lenA: number = loopA.length;
      const lenB: number = loopB.length;
      const ia: number = findDirectedEdge(loopA, lenA, u, v);
      const ib: number = findDirectedEdge(loopB, lenB, v, u);
      if (ia < 0 || ib < 0) continue;

      const aPrev: number = loopA[ia === 0 ? lenA - 1 : ia - 1]!;
      const aNext: number = loopA[(ia + 2) % lenA]!;
      const bPrev: number = loopB[ib === 0 ? lenB - 1 : ib - 1]!;
      const bNext: number = loopB[(ib + 2) % lenB]!;

      const uInterior: boolean =
        owner.has(u * pointCount + aPrev) || owner.has(bNext * pointCount + u);
      const vInterior: boolean =
        owner.has(v * pointCount + bPrev) || owner.has(aNext * pointCount + v);
      if (
        !admitsCorner(
          points[aPrev]!,
          points[u]!,
          points[bNext]!,
          uInterior,
          interiorClearance,
        ) ||
        !admitsCorner(
          points[bPrev]!,
          points[v]!,
          points[aNext]!,
          vInterior,
          interiorClearance,
        )
      ) {
        retry.push(u, v);
        continue;
      }

      // Reject merges where the two polygons touch at another vertex (hole/pinch).
      ++stamp;
      for (let i: number = 0; i < lenA; ++i) vMark[loopA[i]!] = stamp;
      let pinched: boolean = false;
      for (let i: number = 0; i < lenB; ++i) {
        const w: number = loopB[i]!;
        if (w !== u && w !== v && vMark[w] === stamp) {
          pinched = true;
          break;
        }
      }
      if (pinched) continue;

      const merged: number[] = new Array<number>(lenA + lenB - 2);
      let outIdx: number = 0;
      for (let k: number = 1; k < lenB; ++k)
        merged[outIdx++] = loopB[(ib + k) % lenB]!;
      for (let k: number = 1; k < lenA; ++k)
        merged[outIdx++] = loopA[(ia + k) % lenA]!;

      owner.delete(keyUV);
      owner.delete(keyVU);
      if (lenB <= lenA) {
        polys[polyA] = merged;
        polys[polyB] = null;
        relabelEdges(loopB, lenB, v, u, polyA);
      } else {
        polys[polyB] = merged;
        polys[polyA] = null;
        relabelEdges(loopA, lenA, u, v, polyB);
      }
      mergedAny = true;
    }
    if (!mergedAny) break;
    queue = retry;
  }

  const result: IAutoMovieVector2[][] = [];
  for (let p: number = 0; p < triCount; ++p) {
    const loop: number[] | null = polys[p]!;
    if (loop === null) continue;
    const coords: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(
      loop.length,
    );
    for (let i: number = 0; i < loop.length; ++i) coords[i] = points[loop[i]!]!;
    result.push(coords);
  }
  return result;

  function registerEdge(u: number, v: number, poly: number): void {
    const forward: number = u * pointCount + v;
    if (owner.has(forward)) return;
    owner.set(forward, poly);
    const reverse: number = v * pointCount + u;
    if (owner.has(reverse)) diagonals.push(u, v);
  }

  function relabelEdges(
    loop: readonly number[],
    len: number,
    skipFrom: number,
    skipTo: number,
    target: number,
  ): void {
    for (let i: number = 0; i < len; ++i) {
      const from: number = loop[i]!;
      const to: number = loop[i + 1 < len ? i + 1 : 0]!;
      if (from === skipFrom && to === skipTo) continue;
      owner.set(from * pointCount + to, target);
    }
  }
}

function findDirectedEdge(
  loop: readonly number[],
  len: number,
  from: number,
  to: number,
): number {
  for (let i: number = 0; i < len; ++i)
    if (loop[i] === from && loop[i + 1 < len ? i + 1 : 0] === to) return i;
  return -1;
}

/**
 * Whether `prev -> curr -> next` forms an admissible convex corner.
 *
 * Exterior-only corners may continue straight (`orient2d === 0`, forward dot > 0).
 * Corners incident to an adjacent interior edge must turn strictly left beyond
 * `interiorClearance` so `prismCell` keeps `curr` and avoids T-junctions.
 */
function admitsCorner(
  prev: IAutoMovieVector2,
  curr: IAutoMovieVector2,
  next: IAutoMovieVector2,
  interior: boolean,
  interiorClearance: number,
): boolean {
  const sign: number = orient2d(prev.x, prev.y, curr.x, curr.y, next.x, next.y);
  if (sign < 0) return false;
  if (sign === 0) {
    if (interior) return false;
    return (
      (curr.x - prev.x) * (next.x - curr.x) +
        (curr.y - prev.y) * (next.y - curr.y) >
      0
    );
  }
  if (!interior) return true;
  const dx: number = next.x - prev.x;
  const dy: number = next.y - prev.y;
  const span: number = hypotBinary64(dx, dy);
  if (span <= interiorClearance) return false;
  const ux: number = dx / span;
  const uy: number = dy / span;
  const dist: number = (curr.x - prev.x) * uy - (curr.y - prev.y) * ux;
  return dist > interiorClearance;
}
