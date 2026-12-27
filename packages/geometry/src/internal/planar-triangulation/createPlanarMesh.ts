import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { incircleSolidChart } from "../solid-chart-mesh/incircleSolidChart";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import type { IPlanarMesh } from "./IPlanarMesh";
import { planarEdgeEnds } from "./planarEdgeEnds";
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
  /** Edge from which the search for a point starts. */
  let start: number = -1;
  return { points, across, fixed, near, put, turn, insert, swap, flip };

  function put(a: number, b: number, c: number): void {
    across.set(planarEdgeKey(a, b), c);
    across.set(planarEdgeKey(b, c), a);
    across.set(planarEdgeKey(c, a), b);
    near[a] = b;
    near[b] = c;
    near[c] = a;
  }

  function drop(a: number, b: number, c: number): void {
    across.delete(planarEdgeKey(a, b));
    across.delete(planarEdgeKey(b, c));
    across.delete(planarEdgeKey(c, a));
  }

  function turn(a: number, b: number, c: number): number {
    return orientSolidChart(points[a]!, points[b]!, points[c]!);
  }

  function insert(vertex: number): boolean {
    const face: readonly [number, number, number] | undefined = locate(vertex);
    if (!face) return false;
    const [a, b, c] = face;
    const on: number = [turn(a, b, vertex), turn(b, c, vertex), turn(c, a, vertex)].indexOf(
      0,
    );
    const i: number = face[on] ?? -1;
    const j: number = face[(on + 1) % 3]!;
    const k: number = face[(on + 2) % 3]!;
    const other: number | undefined = on < 0
      ? undefined
      : across.get(planarEdgeKey(j, i));
    // An edge of the rim has nothing beyond it and cannot be cut.
    if (on >= 0 && other === undefined) return false;
    drop(a, b, c);
    if (other === undefined) {
      put(a, b, vertex);
      put(b, c, vertex);
      put(c, a, vertex);
      flip([planarEdgeKey(a, b), planarEdgeKey(b, c), planarEdgeKey(c, a)]);
    } else {
      drop(j, i, other);
      put(j, k, vertex);
      put(k, i, vertex);
      put(i, other, vertex);
      put(other, j, vertex);
      flip([
        planarEdgeKey(j, k),
        planarEdgeKey(k, i),
        planarEdgeKey(i, other),
        planarEdgeKey(other, j),
      ]);
    }
    start = planarEdgeKey(vertex, near[vertex]!);
    return true;
  }

  /** Walk to the triangle that holds a point. A walk that leaves a concave mesh is replaced by a search. */
  function locate(
    vertex: number,
  ): readonly [number, number, number] | undefined {
    let edge: number = across.has(start)
      ? start
      : (across.keys().next().value ?? -1);
    for (let step: number = 0; step < across.size; ++step) {
      const [a, b] = planarEdgeEnds(edge);
      const c: number | undefined = across.get(edge);
      if (c === undefined) break;
      if (turn(a, b, vertex) < 0) edge = planarEdgeKey(b, a);
      else if (turn(b, c, vertex) < 0) edge = planarEdgeKey(c, b);
      else if (turn(c, a, vertex) < 0) edge = planarEdgeKey(a, c);
      else return [a, b, c];
    }
    for (const [candidate, c] of across) {
      const [a, b] = planarEdgeEnds(candidate);
      if (
        a < b && a < c &&
        turn(a, b, vertex) >= 0 && turn(b, c, vertex) >= 0 && turn(c, a, vertex) >= 0
      )
        return [a, b, c];
    }
    return undefined;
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
    while (edges.length) {
      const edge: number = edges.pop()!;
      const [a, b] = planarEdgeEnds(edge);
      const c: number | undefined = across.get(edge);
      const d: number | undefined = across.get(planarEdgeKey(b, a));
      if (c === undefined || d === undefined || fixed.has(edge)) continue;
      if (
        incircleSolidChart(points[a]!, points[b]!, points[c]!, points[d]!) <=
        0
      )
        continue;
      swap(a, b);
      edges.push(
        planarEdgeKey(b, c),
        planarEdgeKey(c, a),
        planarEdgeKey(a, d),
        planarEdgeKey(d, b),
      );
    }
  }
}
