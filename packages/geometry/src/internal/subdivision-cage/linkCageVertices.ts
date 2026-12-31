import type { ICageDart } from "./ICageDart";
import type { ICageLinks } from "./ICageLinks";
import { weighCageDart } from "./weighCageDart";

/**
 * Link every vertex of a quad cage with its faces and neighbors.
 *
 * An edge that does not join exactly two faces is sharp, because no smooth
 * surface crosses it.
 */
export function linkCageVertices(
  quads: Int32Array,
  count: number,
  edgeKey: (a: number, b: number) => number | string,
  sharp: ReadonlySet<number | string>,
): ICageLinks {
  const faces: number[][] = Array.from({ length: count }, () => []);
  const neighbors: number[][] = Array.from({ length: count }, () => []);
  const creased: number[][] = Array.from({ length: count }, () => []);
  const border: Uint8Array = new Uint8Array(count);
  const edges: Map<
    number | string,
    { readonly a: number; readonly b: number; count: number }
  > = new Map();
  for (let at: number = 0; at < quads.length; ++at) {
    const a: number = quads[at]!;
    const b: number = quads[(at & 3) === 3 ? at - 3 : at + 1]!;
    faces[a]!.push(at >> 2);
    const key: number | string = edgeKey(a, b);
    const edge = edges.get(key);
    if (edge === undefined) {
      edges.set(key, { a, b, count: 1 });
      neighbors[a]!.push(b);
      neighbors[b]!.push(a);
    } else ++edge.count;
  }
  for (const [key, edge] of edges) {
    if (edge.count === 1) {
      border[edge.a] = 1;
      border[edge.b] = 1;
    }
    if (edge.count === 2 && sharp.has(key) === false) continue;
    creased[edge.a]!.push(edge.b);
    creased[edge.b]!.push(edge.a);
  }
  const darts: Map<number, ICageDart> = new Map();
  for (let v: number = 0; v < count; ++v)
    if (creased[v]!.length === 1 && faces[v]!.length === neighbors[v]!.length)
      darts.set(
        v,
        weighCageDart(v, creased[v]![0]!, neighbors[v]!, faces[v]!, quads),
      );
  return { quads, faces, neighbors, creased, border, darts };
}
