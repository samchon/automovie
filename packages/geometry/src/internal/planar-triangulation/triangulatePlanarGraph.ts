import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPlanarGraphTriangles } from "./IPlanarGraphTriangles";
import type { IPlanarMesh } from "./IPlanarMesh";
import { PLANAR_EDGE_STRIDE } from "./PLANAR_EDGE_STRIDE";
import { createPlanarMesh } from "./createPlanarMesh";
import { drawPlanarEdge } from "./drawPlanarEdge";

/**
 * Cut what closed borders enclose into the constrained Delaunay triangles of its points.
 *
 * All points go into one triangle that is larger than they are, then the edges are drawn, and
 * the outside is flooded from that triangle's corners. Each border on the way turns outside into
 * inside and back, so a hole needs no mark, and neither does the winding of a ring. Points at one
 * place count as the first of them, so rings may touch in a point.
 *
 * @param points Finite places in plan.
 * @param border Edges of closed rings, as pairs of points.
 * @param held Edges that stay whole and enclose nothing.
 * @reference Shewchuk, "Triangle: Engineering a 2D Quality Mesh Generator and Delaunay
 *   Triangulator", 1996: the flood from the outside over edges that are not fixed.
 */
export function triangulatePlanarGraph(
  points: readonly Readonly<AutoMovieVector2Tuple>[],
  border: readonly (readonly [number, number])[],
  held: readonly (readonly [number, number])[] = [],
): IPlanarGraphTriangles {
  const result: IPlanarGraphTriangles = {
    triangles: [],
    held: [],
    crossing: null,
  };
  const count: number = points.length;
  if (count === 0) return result;
  let left: number = Infinity;
  let right: number = -Infinity;
  let low: number = Infinity;
  let high: number = -Infinity;
  const places: Map<string, number> = new Map();
  const same: Int32Array = new Int32Array(count);
  const meshPoints: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(
    count + 3,
  );
  for (let index: number = 0; index < count; ++index) {
    const pt: Readonly<AutoMovieVector2Tuple> = points[index]!;
    const x: number = pt[0];
    const y: number = pt[1];
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < low) low = y;
    if (y > high) high = y;
    const place: string = `${x},${y}`;
    let known: number | undefined = places.get(place);
    if (known === undefined) {
      known = index;
      places.set(place, index);
    }
    same[index] = known;
    meshPoints[index] = [x, y];
  }
  const reach: number = Math.max(right - left, high - low);
  if (!(reach > 0)) return result;

  const a: number = count;
  const b: number = count + 1;
  const c: number = count + 2;
  meshPoints[a] = [left - 4 * reach, low - 4 * reach];
  meshPoints[b] = [left + 28 * reach, low - 4 * reach];
  meshPoints[c] = [left - 4 * reach, low + 28 * reach];
  const mesh: IPlanarMesh = createPlanarMesh(meshPoints);
  mesh.put(a, b, c);
  // From the last point on, so that points on one circle make a fan around it.
  for (let vertex: number = count - 1; vertex >= 0; --vertex)
    if (same[vertex] === vertex) mesh.insert(vertex);

  /** Edges at which outside and inside meet, in both directions. One that is drawn twice parts nothing. */
  const parts: Set<number> = new Set();
  for (let e: number = 0; e < border.length; ++e) {
    const drawn = draw(border[e]!);
    for (let k: number = 0; k < drawn.length; ++k) {
      const seg = drawn[k]!;
      const forward: number = seg[0] * PLANAR_EDGE_STRIDE + seg[1];
      const reverse: number = seg[1] * PLANAR_EDGE_STRIDE + seg[0];
      if (!parts.delete(forward)) parts.add(forward);
      if (!parts.delete(reverse)) parts.add(reverse);
    }
  }
  for (let e: number = 0; e < held.length; ++e) {
    const drawn = draw(held[e]!);
    for (let k: number = 0; k < drawn.length; ++k) result.held.push(drawn[k]!);
  }

  const edgeQueue: number[] = [a * PLANAR_EDGE_STRIDE + b];
  const stateQueue: number[] = [0];
  // The mesh has no reader after the flood, so each triangle leaves it when it is reached.
  const across: Map<number, number> = mesh.across;
  while (edgeQueue.length > 0) {
    const edge: number = edgeQueue.pop()!;
    const state: number = stateQueue.pop()!;
    const tip: number | undefined = across.get(edge);
    if (tip === undefined) continue;
    const from: number = Math.floor(edge / PLANAR_EDGE_STRIDE);
    const to: number = edge - from * PLANAR_EDGE_STRIDE;
    if (state !== 0) result.triangles.push(leastFirst(from, to, tip));

    const s0: number = edge;
    const s1: number = to * PLANAR_EDGE_STRIDE + tip;
    const s2: number = tip * PLANAR_EDGE_STRIDE + from;
    across.delete(s0);
    across.delete(s1);
    across.delete(s2);

    const b0: number = to * PLANAR_EDGE_STRIDE + from;
    if (across.has(b0)) {
      edgeQueue.push(b0);
      stateQueue.push(parts.has(s0) ? 1 - state : state);
    }
    const b1: number = tip * PLANAR_EDGE_STRIDE + to;
    if (across.has(b1)) {
      edgeQueue.push(b1);
      stateQueue.push(parts.has(s1) ? 1 - state : state);
    }
    const b2: number = from * PLANAR_EDGE_STRIDE + tip;
    if (across.has(b2)) {
      edgeQueue.push(b2);
      stateQueue.push(parts.has(s2) ? 1 - state : state);
    }
  }
  result.triangles.sort((one, other) => one[0] - other[0] || one[1] - other[1]);
  return result;

  function draw(
    [from, to]: readonly [number, number],
  ): readonly [number, number][] {
    const { edges, crossing } = drawPlanarEdge(mesh, same[from]!, same[to]!);
    if (crossing) result.crossing ??= [[from, to], crossing];
    return edges;
  }
}

/** The same triangle from its least vertex on. */
function leastFirst(a: number, b: number, c: number): [number, number, number] {
  if (a < b && a < c) return [a, b, c];
  return b < c ? [b, c, a] : [c, a, b];
}
