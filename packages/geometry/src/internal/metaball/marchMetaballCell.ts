import type { IMetaballCorner } from "./IMetaballCorner";
import { METABALL_SECTIONS } from "./METABALL_SECTIONS";
import { METABALL_TETRAHEDRA } from "./METABALL_TETRAHEDRA";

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
  face: (
    a: number,
    b: number,
    c: number,
    from: IMetaballCorner,
    to: IMetaballCorner,
  ) => void,
): boolean {
  let mask: number = 0;
  for (let k: number = 0; k < 8; ++k) if (corners[k]!.level > 0) mask |= 1 << k;
  for (const tet of METABALL_TETRAHEDRA) {
    const signs: number = (mask & 1) | (((mask >> tet[1]) & 1) << 1) |
      (((mask >> tet[2]) & 1) << 2) | ((mask >> 4) & 8);
    const { inside, outside }: { inside: number[]; outside: number[] } = METABALL_SECTIONS[signs]!;
    if (!inside.length || !outside.length) continue;
    const from: IMetaballCorner = corners[tet[inside[0]!]!]!;
    const to: IMetaballCorner = corners[tet[outside[0]!]!]!;
    if (inside.length === 2) {
      const a: number | null = vertex(from, to);
      if (a === null) return false;
      const secondOut: IMetaballCorner = corners[tet[outside[1]!]!]!;
      const b: number | null = vertex(from, secondOut);
      if (b === null) return false;
      const secondIn: IMetaballCorner = corners[tet[inside[1]!]!]!;
      const c: number | null = vertex(secondIn, secondOut);
      if (c === null) return false;
      const d: number | null = vertex(secondIn, to);
      if (d === null) return false;
      face(a, b, c, from, to);
      face(a, c, d, from, to);
    } else {
      const one: IMetaballCorner = inside.length === 1 ? from : to;
      const three: number[] = inside.length === 1 ? outside : inside;
      const a: number | null = vertex(one, corners[tet[three[0]!]!]!);
      if (a === null) return false;
      const b: number | null = vertex(one, corners[tet[three[1]!]!]!);
      if (b === null) return false;
      const c: number | null = vertex(one, corners[tet[three[2]!]!]!);
      if (c === null) return false;
      face(a, b, c, from, to);
    }
  }
  return true;
}
