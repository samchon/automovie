import type { IPlanarMesh } from "./IPlanarMesh";
import { planarEdgeKey } from "./planarEdgeKey";

/**
 * Make the segment between two inner vertices of a Delaunay mesh an edge that stays.
 *
 * Every edge that the segment crosses is flipped until none does, and the new ones are then
 * flipped among themselves until the mesh is as near to Delaunay as the fixed edges let it be.
 * Where the segment passes through a vertex it becomes two edges.
 *
 * @returns The edges of the segment, and the fixed edge that it crosses, where it stops.
 * @reference Sloan, "A fast algorithm for generating constrained Delaunay triangulations",
 *   Computers and Structures 47(3), 1993: the flips of the crossed edges.
 * @reference [CDT](https://github.com/artem-ogre/CDT): a segment that passes through a vertex.
 */
export function drawPlanarEdge(
  mesh: IPlanarMesh,
  from: number,
  to: number,
): { edges: [number, number][]; crossing: [number, number] | null } {
  const { points, across, fixed, near, turn } = mesh;
  const edges: [number, number][] = [];
  for (let at: number = from; at !== to; ) {
    const { end, crossed } = follow(at);
    const barrier: [number, number] | undefined = crossed.find(([a, b]) =>
      fixed.has(planarEdgeKey(a, b)),
    );
    if (barrier) return { edges, crossing: barrier };
    const made: number[] = clear(at, end, crossed);
    fixed.add(planarEdgeKey(at, end)).add(planarEdgeKey(end, at));
    mesh.flip(made);
    edges.push([at, end]);
    at = end;
  }
  return { edges, crossing: null };

  /** The next vertex on the way from one vertex to the last one, with the edges crossed before it. */
  function follow(at: number): { end: number; crossed: [number, number][] } {
    const first: number = near[at]!;
    let right: number = first;
    do {
      const left: number = across.get(planarEdgeKey(at, right))!;
      const side: number = turn(at, to, right);
      if (right === to || (side === 0 &&
        isAhead(at, right)))
        return { end: right, crossed: [] };
      if (side < 0 && turn(at, to, left) > 0) return cross(at, right, left);
      right = left;
    } while (right !== first);
    throw new RangeError(
      "A segment starts at a vertex that no triangle surrounds.",
    );
  }

  function cross(
    at: number,
    right: number,
    left: number,
  ): { end: number; crossed: [number, number][] } {
    const crossed: [number, number][] = [];
    for (;;) {
      crossed.push([right, left]);
      const beyond: number = across.get(planarEdgeKey(left, right))!;
      const side: number = beyond === to ? 0 : turn(at, to, beyond);
      if (side === 0) return { end: beyond, crossed };
      if (side > 0) left = beyond;
      else right = beyond;
    }
  }

  /** Flip every crossed edge out of the way, and give the other edges that came instead. */
  function clear(
    at: number,
    end: number,
    crossed: readonly [number, number][],
  ): number[] {
    const made: number[] = [];
    const queue: (readonly [number, number])[] = [...crossed];
    for (let i: number = 0; i < queue.length; ++i) {
      const [a, b] = queue[i]!;
      const c: number = across.get(planarEdgeKey(a, b))!;
      const d: number = across.get(planarEdgeKey(b, a))!;
      // Only a convex pair has another diagonal. A later flip makes the pair so.
      if (turn(c, d, a) * turn(c, d, b) >= 0) queue.push([a, b]);
      else {
        const next: readonly [number, number] = mesh.swap(a, b);
        if (
          next.some((one) => one === at || one === end) ||
          turn(at, end, c) * turn(at, end, d) > 0
        )
          made.push(planarEdgeKey(c, d));
        else queue.push(next);
      }
    }
    return made;
  }

  /** Whether a vertex on the line of the segment lies on its way and not behind its start. */
  function isAhead(at: number, vertex: number): boolean {
    const [a, b, c] = [points[at]!, points[to]!, points[vertex]!];
    const axis: 0 | 1 = a[0] === b[0] ? 1 : 0;
    return b[axis] > a[axis] === c[axis] > a[axis];
  }
}
