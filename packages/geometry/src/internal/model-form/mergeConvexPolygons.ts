import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Merge counter-clockwise triangulation triangles into maximal simple convex
 * polygons by Hertel-Mehlhorn diagonal removal.
 *
 * Uses an in-place half-edge ring with small-to-large union-find polygon
 * ownership and vertex sets so each diagonal merge splices in O(1) without
 * scanning or copying growing polygon loops. Corners incident to another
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

  const totalEdges: number = 3 * triCount;
  const eFrom: Int32Array = new Int32Array(totalEdges);
  const eTo: Int32Array = new Int32Array(totalEdges);
  const eNext: Int32Array = new Int32Array(totalEdges);
  const ePrev: Int32Array = new Int32Array(totalEdges);
  const eTwin: Int32Array = new Int32Array(totalEdges);
  eTwin.fill(-1);
  const ePoly: Int32Array = new Int32Array(totalEdges);
  const eAlive: Uint8Array = new Uint8Array(totalEdges);
  eAlive.fill(1);

  const parent: Int32Array = new Int32Array(triCount);
  const polyHead: Int32Array = new Int32Array(triCount);
  const polyVerts: (Set<number> | null)[] = new Array<Set<number> | null>(
    triCount,
  );
  const edgeByKey: Map<number, number> = new Map<number, number>();
  const diagonals: number[] = [];

  for (let t: number = 0; t < triCount; ++t) {
    const o: number = 3 * t;
    const a: number = triangles[o]!;
    const b: number = triangles[o + 1]!;
    const c: number = triangles[o + 2]!;
    parent[t] = t;
    polyHead[t] = o;
    polyVerts[t] = new Set<number>([a, b, c]);

    eFrom[o] = a;
    eTo[o] = b;
    eNext[o] = o + 1;
    ePrev[o] = o + 2;
    ePoly[o] = t;

    eFrom[o + 1] = b;
    eTo[o + 1] = c;
    eNext[o + 1] = o + 2;
    ePrev[o + 1] = o;
    ePoly[o + 1] = t;

    eFrom[o + 2] = c;
    eTo[o + 2] = a;
    eNext[o + 2] = o;
    ePrev[o + 2] = o + 1;
    ePoly[o + 2] = t;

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
    registerEdge(o, a, b);
    registerEdge(o + 1, b, c);
    registerEdge(o + 2, c, a);
  }

  let reach: number = 0;
  for (let i: number = 0; i < pointCount; ++i) {
    const p: IAutoMovieVector2 = points[i]!;
    reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  }
  const interiorClearance: number = 4 * weldDistance(reach);

  let queue: number[] = diagonals;

  // Two passes catch quad-to-quad merges that become convex after inner
  // triangle diagonals merge on the first pass.
  for (let pass: number = 0; pass < 2 && queue.length > 0; ++pass) {
    const retry: number[] = [];
    let mergedAny: boolean = false;
    for (let d: number = 0; d < queue.length; ++d) {
      const eA: number = queue[d]!;
      if (eAlive[eA] === 0) continue;
      const eB: number = eTwin[eA]!;
      if (eB < 0 || eAlive[eB] === 0) continue;
      const polyA: number = findPoly(ePoly[eA]!);
      const polyB: number = findPoly(ePoly[eB]!);
      if (polyA === polyB) continue;

      const u: number = eFrom[eA]!;
      const v: number = eTo[eA]!;
      const prevA: number = ePrev[eA]!;
      const nextA: number = eNext[eA]!;
      const prevB: number = ePrev[eB]!;
      const nextB: number = eNext[eB]!;

      const aPrev: number = eFrom[prevA]!;
      const aNext: number = eTo[nextA]!;
      const bPrev: number = eFrom[prevB]!;
      const bNext: number = eTo[nextB]!;

      const uInterior: boolean =
        (eTwin[prevA]! >= 0 && eAlive[eTwin[prevA]!] === 1) ||
        (eTwin[nextB]! >= 0 && eAlive[eTwin[nextB]!] === 1);
      const vInterior: boolean =
        (eTwin[prevB]! >= 0 && eAlive[eTwin[prevB]!] === 1) ||
        (eTwin[nextA]! >= 0 && eAlive[eTwin[nextA]!] === 1);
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
        retry.push(eA);
        continue;
      }

      // Reject merges where the two polygons touch at another vertex (hole/pinch)
      // using small-to-large vertex-set inspection in O(min(|A|, |B|)).
      const vertsA: Set<number> = polyVerts[polyA]!;
      const vertsB: Set<number> = polyVerts[polyB]!;
      const keepA: boolean = vertsB.size <= vertsA.size;
      const smallVerts: Set<number> = keepA ? vertsB : vertsA;
      const largeVerts: Set<number> = keepA ? vertsA : vertsB;
      let pinched: boolean = false;
      for (const w of smallVerts) {
        if (w !== u && w !== v && largeVerts.has(w)) {
          pinched = true;
          break;
        }
      }
      if (pinched) continue;

      // O(1) in-place splice of the two cyclic half-edge rings.
      eNext[prevA] = nextB;
      ePrev[nextB] = prevA;
      eNext[prevB] = nextA;
      ePrev[nextA] = prevB;
      eAlive[eA] = 0;
      eAlive[eB] = 0;

      const keptPoly: number = keepA ? polyA : polyB;
      const droppedPoly: number = keepA ? polyB : polyA;
      for (const w of smallVerts) largeVerts.add(w);
      parent[droppedPoly] = keptPoly;
      polyHead[keptPoly] = prevA;
      polyHead[droppedPoly] = -1;
      polyVerts[droppedPoly] = null;
      mergedAny = true;
    }
    if (!mergedAny) break;
    queue = retry;
  }

  const result: IAutoMovieVector2[][] = [];
  for (let p: number = 0; p < triCount; ++p) {
    const start: number = polyHead[p]!;
    if (start < 0) continue;
    const coords: IAutoMovieVector2[] = [];
    let e: number = start;
    do {
      coords.push(points[eFrom[e]!]!);
      e = eNext[e]!;
    } while (e !== start);
    result.push(coords);
  }
  return result;

  function findPoly(p: number): number {
    let root: number = p;
    let nextRoot: number = parent[root]!;
    while (nextRoot !== root) {
      root = nextRoot;
      nextRoot = parent[root]!;
    }
    let curr: number = p;
    while (curr !== root) {
      const next: number = parent[curr]!;
      parent[curr] = root;
      curr = next;
    }
    return root;
  }

  function registerEdge(edge: number, u: number, v: number): void {
    const forward: number = u * pointCount + v;
    if (edgeByKey.has(forward)) return;
    edgeByKey.set(forward, edge);
    const reverse: number = v * pointCount + u;
    const twin: number | undefined = edgeByKey.get(reverse);
    if (twin !== undefined) {
      eTwin[edge] = twin;
      eTwin[twin] = edge;
      diagonals.push(edge);
    }
  }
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
