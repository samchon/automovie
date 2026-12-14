import type { IMetaballCorner } from "./IMetaballCorner";

/**
 * Cut a Freudenthal triangulation by the linear density interpolant.
 *
 * The six coordinate permutations give paths from 000 to 111. Every shared
 * square uses its low-to-high diagonal. Enumerate the minority side directly
 * (Doi and Koide, An Efficient Method of Triangulating Equi-Valued Surfaces
 * by Using Tetrahedral Cells, 1991). In a 2+2 split the four crossing edges
 * form a quad in alternating endpoint order.
 */
export function marchMetaballCell(
  corners: IMetaballCorner[],
  vertex: (a: IMetaballCorner, b: IMetaballCorner) => number,
  face: (a: number, b: number, c: number, from: IMetaballCorner, to: IMetaballCorner) => void,
): void {
  for (const i of [1, 2, 4])
    for (const j of [1, 2, 4]) {
      if (i === j) continue;
      const inside: IMetaballCorner[] = [];
      const outside: IMetaballCorner[] = [];
      for (const k of [0, i, i + j, 7]) {
        const corner: IMetaballCorner = corners[k]!;
        (corner.level > 0 ? inside : outside).push(corner);
      }
      if (!inside.length || !outside.length) continue;
      const from: IMetaballCorner = inside[0]!;
      const to: IMetaballCorner = outside[0]!;
      if (inside.length === 2) {
        const a: number = vertex(from, to);
        const b: number = vertex(from, outside[1]!);
        const c: number = vertex(inside[1]!, outside[1]!);
        const d: number = vertex(inside[1]!, to);
        face(a, b, c, from, to);
        face(a, c, d, from, to);
      } else {
        const one: IMetaballCorner = inside.length === 1 ? from : to;
        const three: IMetaballCorner[] = inside.length === 1 ? outside : inside;
        face(
          vertex(one, three[0]!),
          vertex(one, three[1]!),
          vertex(one, three[2]!),
          from,
          to,
        );
      }
    }
}
