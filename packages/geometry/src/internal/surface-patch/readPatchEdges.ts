import type { IPatchEdge } from "./IPatchEdge";

/**
 * List a mesh's edges with the triangles beside them, in the order the
 * triangles meet them. Null when an edge has more than two triangles or two
 * triangles run it in the same direction, so the mesh is no oriented surface.
 */
export function readPatchEdges(
  triangles: readonly number[],
  vertices: number,
): Map<number, IPatchEdge> | null {
  const edges: Map<number, IPatchEdge> = new Map();
  for (let i: number = 0; i < triangles.length; ++i) {
    const t: number = Math.floor(i / 3);
    const from: number = triangles[i]!;
    const to: number = triangles[3 * t + ((i + 1) % 3)]!;
    const tip: number = triangles[3 * t + ((i + 2) % 3)]!;
    const a: number = Math.min(from, to);
    const b: number = Math.max(from, to);
    const key: number = a * vertices + b;
    const known: IPatchEdge | undefined = edges.get(key);
    // The first triangle that runs the edge from a to b is its left one.
    if (known === undefined)
      edges.set(
        key,
        from === a
          ? { a, b, left: t, leftTip: tip, right: -1, rightTip: -1 }
          : { a, b, left: -1, leftTip: -1, right: t, rightTip: tip },
      );
    else if (from === a && known.left === -1) {
      known.left = t;
      known.leftTip = tip;
    } else if (from !== a && known.right === -1) {
      known.right = t;
      known.rightTip = tip;
    } else return null;
  }
  return edges;
}
