import type { IMetaballCorner } from "./IMetaballCorner";

/**
 * Cut a Freudenthal triangulation by the linear density interpolant.
 *
 * The six coordinate permutations give paths from 000 to 111. Every shared
 * square uses its low-to-high diagonal. Enumerate the minority side directly
 * (Doi and Koide, An Efficient Method of Triangulating Equi-Valued Surfaces
 * by Using Tetrahedral Cells, 1991). In a 2+2 split the four crossing edges
 * form a quad in alternating endpoint order.
 *
 * Return false at the first missing vertex so no further crossing consumes
 * the field evaluation budget.
 */
export function marchMetaballCell(
  corners: IMetaballCorner[],
  vertex: (a: IMetaballCorner, b: IMetaballCorner) => number | null,
  face: (a: number, b: number, c: number, from: IMetaballCorner, to: IMetaballCorner) => void,
): boolean {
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
        const a: number | null = vertex(from, to);
        if (a === null) return false;
        const b: number | null = vertex(from, outside[1]!);
        if (b === null) return false;
        const c: number | null = vertex(inside[1]!, outside[1]!);
        if (c === null) return false;
        const d: number | null = vertex(inside[1]!, to);
        if (d === null) return false;
        face(a, b, c, from, to);
        face(a, c, d, from, to);
      } else {
        const one: IMetaballCorner = inside.length === 1 ? from : to;
        const three: IMetaballCorner[] = inside.length === 1 ? outside : inside;
        const a: number | null = vertex(one, three[0]!);
        if (a === null) return false;
        const b: number | null = vertex(one, three[1]!);
        if (b === null) return false;
        const c: number | null = vertex(one, three[2]!);
        if (c === null) return false;
        face(a, b, c, from, to);
      }
    }
  return true;
}
