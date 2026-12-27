import { METABALL_SECTIONS } from "../metaball/METABALL_SECTIONS";
import { METABALL_TETRAHEDRA } from "../metaball/METABALL_TETRAHEDRA";

/**
 * Cut one unit cube cell between its interior and exterior corners using the
 * Freudenthal six-tetrahedra decomposition along the `000 -> 111` diagonal
 * (Doi & Koide 1991).
 *
 * Each corner index `0..7` encodes `(x, y, z)` in bits `0, 1, 2`. Neighboring
 * cubes split every shared face along its identical low-to-high diagonal, so
 * emitted meshes close watertightly across grids.
 *
 * @param inside Eight boolean flags indicating whether each corner lies inside the solid.
 * @param face Callback receiving each cut triangle as three crossing edges `[innerCorner, outerCorner]`
 *   oriented counterclockwise when viewed from outside the solid.
 */
export function cutTetrahedralCell(
  inside: readonly boolean[],
  face: (
    a: readonly [number, number],
    b: readonly [number, number],
    c: readonly [number, number],
  ) => void,
): void {
  let mask: number = 0;
  for (let k: number = 0; k < 8; ++k) if (inside[k]) mask |= 1 << k;
  if (mask === 0 || mask === 255) return;

  for (const tet of METABALL_TETRAHEDRA) {
    const signs: number =
      (mask & 1) |
      (((mask >> tet[1]) & 1) << 1) |
      (((mask >> tet[2]) & 1) << 2) |
      ((mask >> 4) & 8);
    const { inside: inner, outside: outer } = METABALL_SECTIONS[signs]!;
    if (inner.length === 0 || outer.length === 0) continue;
    if (inner.length === 2) {
      const a: number = tet[inner[0]!]!;
      const b: number = tet[inner[1]!]!;
      const c: number = tet[outer[0]!]!;
      const d: number = tet[outer[1]!]!;
      emitOriented([a, c], [a, d], [b, d], face);
      emitOriented([a, c], [b, d], [b, c], face);
    } else if (inner.length === 1) {
      const i0: number = tet[inner[0]!]!;
      emitOriented(
        [i0, tet[outer[0]!]!],
        [i0, tet[outer[1]!]!],
        [i0, tet[outer[2]!]!],
        face,
      );
    } else {
      const o0: number = tet[outer[0]!]!;
      emitOriented(
        [tet[inner[0]!]!, o0],
        [tet[inner[1]!]!, o0],
        [tet[inner[2]!]!, o0],
        face,
      );
    }
  }
}

type CellEdge = readonly [number, number];

/**
 * Orient one tetrahedral cut triangle counterclockwise seen from outside using exact
 * integer edge-midpoint differences against `outer - inner` on edge `a`.
 */
function emitOriented(
  a: CellEdge,
  b: CellEdge,
  c: CellEdge,
  face: (a: CellEdge, b: CellEdge, c: CellEdge) => void,
): void {
  const px: number = (a[0] & 1) + (a[1] & 1);
  const py: number = ((a[0] >> 1) & 1) + ((a[1] >> 1) & 1);
  const pz: number = ((a[0] >> 2) & 1) + ((a[1] >> 2) & 1);
  const ex: number = (b[0] & 1) + (b[1] & 1) - px;
  const ey: number = ((b[0] >> 1) & 1) + ((b[1] >> 1) & 1) - py;
  const ez: number = ((b[0] >> 2) & 1) + ((b[1] >> 2) & 1) - pz;
  const fx: number = (c[0] & 1) + (c[1] & 1) - px;
  const fy: number = ((c[0] >> 1) & 1) + ((c[1] >> 1) & 1) - py;
  const fz: number = ((c[0] >> 2) & 1) + ((c[1] >> 2) & 1) - pz;
  const ox: number = (a[1] & 1) - (a[0] & 1);
  const oy: number = ((a[1] >> 1) & 1) - ((a[0] >> 1) & 1);
  const oz: number = ((a[1] >> 2) & 1) - ((a[0] >> 2) & 1);
  const side: number =
    (ey * fz - ez * fy) * ox +
    (ez * fx - ex * fz) * oy +
    (ex * fy - ey * fx) * oz;
  if (side > 0) face(a, b, c);
  else face(a, c, b);
}
