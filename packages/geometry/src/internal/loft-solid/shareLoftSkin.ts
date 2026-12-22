import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { boundLoftSolid } from "./boundLoftSolid";
import { readLoftSolid } from "./readLoftSolid";

/** Surfaces closer than half a cell of the finer part are one skin to the mesh that is cut from them. */
const SAME_SKIN: number = 1 / 2;

/**
 * Settle which part draws the skin where several parts of a body trace it.
 *
 * A part keeps its whole share where it stands clear of the others, and none
 * where it lies inside another or closes an end there. On the skin in between
 * the share follows the ways along the surface to both, so the parts take turns
 * smoothly and none shows its rim.
 *
 * What a difference takes away is no part of the body and keeps its share.
 */
export function shareLoftSkin(tree: ILoftComposition): ILoftComposition {
  const added: ILoftComposition.IPart[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type === "part") added.push(node);
    else (node.type === "union" ? node.children : node.children.slice(0, 1)).forEach(visit);
  })(tree);
  // A part and its reflection stand in the same surroundings.
  const known: Map<ILoftSolid, Float64Array> = new Map();
  const share = (node: ILoftComposition, radius: number): ILoftComposition => {
    if (node.type !== "part") return {
      ...node, children: node.children.map((child, i) => (node.type === "union" || i === 0 ? share(child, node.radius) : child)),
    };
    let holds: Float64Array | undefined = known.get(node.solid);
    if (!holds) known.set(node.solid, (holds = measureHolds(node, added, radius)));
    return { ...node, holds };
  };
  return share(tree, 0);
}

function measureHolds(part: ILoftComposition.IPart, added: readonly ILoftComposition.IPart[], radius: number): Float64Array {
  const { solid, mirrored } = part;
  const { positions, charts, period } = solid;
  const count: number = positions.length / 3;
  /** Distance to the other parts in cells of the finer one. Beyond one cell it only says so. */
  const beside = (v: number): number => {
    const [x, y, z] = [(mirrored ? -1 : 1) * positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    let least: number = 1;
    for (const other of added) {
      if (other === part) continue;
      const cell: number = Math.min(solid.detail, other.solid.detail);
      const px: number = other.mirrored ? -x : x;
      if (boundLoftSolid(other.solid, 0, px, y, z) >= (least * cell) ** 2) continue;
      least = Math.min(least, readLoftSolid({ solid: other.solid, root: 0 }, px, y, z).distance / cell);
    }
    return least;
  };
  const besides: Float64Array = Float64Array.from({ length: count }, (_, v) => beside(v));
  // The points that close the ends are the first and the last vertex.
  const last: number = charts[2 * (count - 1)]! - 1;
  const [start, end] = [!period && besides[0]! < 0, !period && besides[count - 1]! < 0];
  const closing: boolean[] = Array.from({ length: count }, (_, v) =>
    (start && charts[2 * v]! <= 0) || (end && charts[2 * v]! >= last));
  const ways: ReturnType<typeof linkVertices> = linkVertices(solid);
  const clear: Float64Array = measureWays(ways, (v) => !closing[v] && besides[v]! > SAME_SKIN);
  const buried: Float64Array = measureWays(ways, (v) => besides[v]! < -SAME_SKIN);
  const ends: Float64Array = measureWays(ways, (v) => closing[v]!);
  const ease = (t: number): number => (t >= 1 ? 1 : t * t * (3 - 2 * t));
  return Float64Array.from({ length: count }, (_, v) => {
    const own: number = buried[v] === Infinity ? 1 : clear[v] === Infinity ? 0 : buried[v]! / (buried[v]! + clear[v]! || 1);
    // The round of a join is over at two radii from the end.
    return ease(own) * ease(ends[v]! / (2 * radius || 1));
  });
}

/** Neighbours of every vertex and the ways to them. Vertices on one place are one. */
function linkVertices({ positions, triangles }: ILoftSolid): { same: Int32Array; links: Map<number, number>[] } {
  const places: Map<string, number> = new Map();
  const same: Int32Array = Int32Array.from({ length: positions.length / 3 }, (_, v) => {
    const key: string = positions.subarray(3 * v, 3 * v + 3).join();
    const first: number | undefined = places.get(key);
    if (first === undefined) places.set(key, v);
    return first ?? v;
  });
  const links: Map<number, number>[] = Array.from(same, () => new Map());
  for (let i = 0; i < triangles.length; ++i) {
    const [a, b] = [same[triangles[i]!]!, same[triangles[i % 3 === 2 ? i - 2 : i + 1]!]!];
    const way: number = Math.hypot(...[0, 1, 2].map((k) => positions[3 * a + k]! - positions[3 * b + k]!));
    links[a]!.set(b, way);
    links[b]!.set(a, way);
  }
  return { same, links };
}

/** Shortest way over the edges from every vertex to the nearest source (Dijkstra). */
function measureWays({ same, links }: ReturnType<typeof linkVertices>, source: (v: number) => boolean): Float64Array {
  const ways: Float64Array = new Float64Array(same.length).fill(Infinity);
  const heap: [way: number, v: number][] = [];
  const push = (way: number, v: number): void => {
    let i: number = heap.push([way, v]) - 1;
    for (let up = (i - 1) >> 1; i > 0 && heap[up]![0] > way; up = (i - 1) >> 1) {
      [heap[i], heap[up]] = [heap[up]!, heap[i]!];
      i = up;
    }
  };
  const pop = (): [number, number] => {
    const top: [number, number] = heap[0]!;
    const tail: [number, number] = heap.pop()!;
    if (heap.length) {
      heap[0] = tail;
      for (let i = 0; ;) {
        let next: number = i;
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < heap.length && heap[child]![0] < heap[next]![0]) next = child;
        if (next === i) break;
        [heap[i], heap[next]] = [heap[next]!, heap[i]!];
        i = next;
      }
    }
    return top;
  };
  same.forEach((first, v) => {
    if (ways[first] === 0 || !source(v)) return;
    ways[first] = 0;
    push(0, first);
  });
  while (heap.length) {
    const [way, v] = pop();
    if (way > ways[v]!) continue;
    for (const [next, step] of links[v]!) {
      if (way + step >= ways[next]!) continue;
      ways[next] = way + step;
      push(way + step, next);
    }
  }
  return ways.map((_, v) => ways[same[v]!]!);
}
