import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPlanarGraphTriangles } from "./IPlanarGraphTriangles";
import type { IPlanarMesh } from "./IPlanarMesh";
import { createPlanarMesh } from "./createPlanarMesh";
import { drawPlanarEdge } from "./drawPlanarEdge";
import { planarEdgeEnds } from "./planarEdgeEnds";
import { planarEdgeKey } from "./planarEdgeKey";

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
  const [left, low]: readonly [number, number] = farthest(Math.min, Infinity);
  const [right, high]: readonly [number, number] = farthest(
    Math.max,
    -Infinity,
  );
  const reach: number = Math.max(right - left, high - low);
  if (!(reach > 0)) return result;

  const places: Map<string, number> = new Map();
  const same: readonly number[] = points.map(([x, y], index): number => {
    const place: string = `${x},${y}`;
    if (!places.has(place)) places.set(place, index);
    return places.get(place)!;
  });
  const [a, b, c] = [points.length, points.length + 1, points.length + 2];
  const mesh: IPlanarMesh = createPlanarMesh([
    ...points.map(([x, y]): AutoMovieVector2Tuple => [x, y]),
    [left - 4 * reach, low - 4 * reach],
    [left + 28 * reach, low - 4 * reach],
    [left - 4 * reach, low + 28 * reach],
  ]);
  mesh.put(a, b, c);
  // From the last point on, so that points on one circle make a fan around it.
  for (let vertex: number = points.length - 1; vertex >= 0; --vertex)
    if (same[vertex] === vertex) mesh.insert(vertex);

  /** Edges at which outside and inside meet, in both directions. One that is drawn twice parts nothing. */
  const parts: Set<number> = new Set();
  for (const edge of border)
    for (const [from, to] of draw(edge))
      for (const key of [planarEdgeKey(from, to), planarEdgeKey(to, from)])
        if (!parts.delete(key)) parts.add(key);
  for (const edge of held) result.held.push(...draw(edge));

  const inside: Map<number, boolean> = new Map();
  const queue: (readonly [edge: number, inside: boolean])[] = [
    [planarEdgeKey(a, b), false],
  ];
  while (queue.length) {
    const [edge, state] = queue.pop()!;
    if (inside.has(edge)) continue;
    const [from, to] = planarEdgeEnds(edge);
    const tip: number = mesh.across.get(edge)!;
    if (state) result.triangles.push(leastFirst(from, to, tip));
    for (const [one, other] of [
      [from, to],
      [to, tip],
      [tip, from],
    ] as const) {
      const [side, beyond] = [
        planarEdgeKey(one, other),
        planarEdgeKey(other, one),
      ];
      inside.set(side, state);
      if (mesh.across.has(beyond))
        queue.push([beyond, state !== parts.has(side)]);
    }
  }
  result.triangles.sort((one, other) => one[0] - other[0] || one[1] - other[1]);
  return result;

  function farthest(
    pick: (one: number, other: number) => number,
    start: number,
  ): readonly [number, number] {
    return points.reduce<readonly [number, number]>(
      ([u, v], [x, y]) => [pick(u, x), pick(v, y)],
      [start, start],
    );
  }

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
