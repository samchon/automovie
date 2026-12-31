import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { incircleSolidChart } from "../solid-chart-mesh/incircleSolidChart";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import type { IPlanarMesh } from "./IPlanarMesh";
import { PLANAR_EDGE_STRIDE } from "./PLANAR_EDGE_STRIDE";
import { planarEdgeKey } from "./planarEdgeKey";

/**
 * Hold plan triangles by their directed edges, so that points can be inserted and edges flipped.
 *
 * A new point goes into the triangle that holds it, and the edges around it are flipped until
 * none is worse than its other diagonal. The predicates are exact, so the flips end and leave a
 * Delaunay mesh of one that was so.
 *
 * @param points The vertices. The mesh starts without a triangle.
 * @reference Lawson, "Software for C1 surface interpolation", Mathematical Software III, 1977: the flips.
 */
export function createPlanarMesh(points: AutoMovieVector2Tuple[]): IPlanarMesh {
  const across: Map<number, number> = new Map();
  const fixed: Set<number> = new Set();
  const near: number[] = [];
  const flipStack: number[] = [];
  /** Edge from which the search for a point starts. */
  let start: number = -1;
  // Reused scratch for locate() to avoid tuple allocations per vertex insertion.
  let locA: number = -1;
  let locB: number = -1;
  let locC: number = -1;
  let locOn: number = -1;
  return { points, across, fixed, near, put, turn, insert, swap, flip };

  function put(a: number, b: number, c: number): void {
    across.set(a * PLANAR_EDGE_STRIDE + b, c);
    across.set(b * PLANAR_EDGE_STRIDE + c, a);
    across.set(c * PLANAR_EDGE_STRIDE + a, b);
    near[a] = b;
    near[b] = c;
    near[c] = a;
  }

  function drop(a: number, b: number, c: number): void {
    across.delete(a * PLANAR_EDGE_STRIDE + b);
    across.delete(b * PLANAR_EDGE_STRIDE + c);
    across.delete(c * PLANAR_EDGE_STRIDE + a);
  }

  function turn(a: number, b: number, c: number): number {
    return orientSolidChart(points[a]!, points[b]!, points[c]!);
  }

  function insert(vertex: number): boolean {
    if (!locate(vertex)) return false;
    const a: number = locA;
    const b: number = locB;
    const c: number = locC;
    const on: number = locOn;
    let i: number = -1;
    let j: number = -1;
    let k: number = -1;
    if (on === 0) {
      i = a;
      j = b;
      k = c;
    } else if (on === 1) {
      i = b;
      j = c;
      k = a;
    } else if (on === 2) {
      i = c;
      j = a;
      k = b;
    }
    const other: number | undefined = on < 0
      ? undefined
      : across.get(j * PLANAR_EDGE_STRIDE + i);
    // An edge of the rim has nothing beyond it and cannot be cut.
    if (on >= 0 && other === undefined) return false;
    drop(a, b, c);
    if (other === undefined) {
      put(a, b, vertex);
      put(b, c, vertex);
      put(c, a, vertex);
      flipStack.push(
        a * PLANAR_EDGE_STRIDE + b,
        b * PLANAR_EDGE_STRIDE + c,
        c * PLANAR_EDGE_STRIDE + a,
      );
      flip(flipStack);
    } else {
      drop(j, i, other);
      put(j, k, vertex);
      put(k, i, vertex);
      put(i, other, vertex);
      put(other, j, vertex);
      flipStack.push(
        j * PLANAR_EDGE_STRIDE + k,
        k * PLANAR_EDGE_STRIDE + i,
        i * PLANAR_EDGE_STRIDE + other,
        other * PLANAR_EDGE_STRIDE + j,
      );
      flip(flipStack);
    }
    start = vertex * PLANAR_EDGE_STRIDE + near[vertex]!;
    return true;
  }

  /**
   * Walk to the triangle that holds a point, skipping the already-proven entry
   * edge orientation after step 0 and preserving which edge (if any) contains
   * the point so `insert` needs zero redundant orientation calls.
   */
  function locate(vertex: number): boolean {
    let edge: number = across.has(start)
      ? start
      : (across.keys().next().value ?? -1);
    const limit: number = across.size;
    let entered: boolean = false;
    for (let step: number = 0; step < limit; ++step) {
      const c: number | undefined = across.get(edge);
      if (c === undefined) break;
      const a: number = Math.floor(edge / PLANAR_EDGE_STRIDE);
      const b: number = edge - a * PLANAR_EDGE_STRIDE;
      let t0: number = 1;
      if (!entered) {
        t0 = turn(a, b, vertex);
        if (t0 < 0) {
          edge = b * PLANAR_EDGE_STRIDE + a;
          entered = true;
          continue;
        }
      }
      const t1: number = turn(b, c, vertex);
      if (t1 < 0) {
        edge = c * PLANAR_EDGE_STRIDE + b;
        entered = true;
        continue;
      }
      const t2: number = turn(c, a, vertex);
      if (t2 < 0) {
        edge = a * PLANAR_EDGE_STRIDE + c;
        entered = true;
        continue;
      }
      locA = a;
      locB = b;
      locC = c;
      locOn = t0 === 0 ? 0 : t1 === 0 ? 1 : t2 === 0 ? 2 : -1;
      return true;
    }
    for (const [candidate, c] of across) {
      const a: number = Math.floor(candidate / PLANAR_EDGE_STRIDE);
      const b: number = candidate - a * PLANAR_EDGE_STRIDE;
      if (a >= b || a >= c) continue;
      const t0: number = turn(a, b, vertex);
      if (t0 < 0) continue;
      const t1: number = turn(b, c, vertex);
      if (t1 < 0) continue;
      const t2: number = turn(c, a, vertex);
      if (t2 < 0) continue;
      locA = a;
      locB = b;
      locC = c;
      locOn = t0 === 0 ? 0 : t1 === 0 ? 1 : t2 === 0 ? 2 : -1;
      return true;
    }
    return false;
  }

  function swap(a: number, b: number): readonly [number, number] {
    const c: number = across.get(planarEdgeKey(a, b))!;
    const d: number = across.get(planarEdgeKey(b, a))!;
    drop(a, b, c);
    drop(b, a, d);
    put(c, d, b);
    put(d, c, a);
    return [c, d];
  }

  function flip(edges: number[]): void {
    while (edges.length > 0) {
      const edge: number = edges.pop()!;
      if (fixed.has(edge)) continue;
      const c: number | undefined = across.get(edge);
      if (c === undefined) continue;
      const a: number = Math.floor(edge / PLANAR_EDGE_STRIDE);
      const b: number = edge - a * PLANAR_EDGE_STRIDE;
      const d: number | undefined = across.get(b * PLANAR_EDGE_STRIDE + a);
      if (d === undefined) continue;
      if (
        incircleSolidChart(points[a]!, points[b]!, points[c]!, points[d]!) <=
        0
      )
        continue;
      drop(a, b, c);
      drop(b, a, d);
      put(c, d, b);
      put(d, c, a);
      edges.push(
        b * PLANAR_EDGE_STRIDE + c,
        c * PLANAR_EDGE_STRIDE + a,
        a * PLANAR_EDGE_STRIDE + d,
        d * PLANAR_EDGE_STRIDE + b,
      );
    }
  }
}
