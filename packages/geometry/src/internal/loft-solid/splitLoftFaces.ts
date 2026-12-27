import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Split the quads of a contour into triangles.
 *
 * A diagonal whose two triangles both face the way of their normals comes before one that turns a
 * triangle over. Between two such diagonals the one whose triangles face every corner best is taken.
 *
 * @returns The corners of three to a triangle, in the order of the faces, two triangles to a quad,
 *   and the faces that hold a triangle turned over.
 */
export function splitLoftFaces({ positions, normals, faces }: {
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly faces: readonly (readonly number[])[];
}): { readonly indices: readonly number[]; readonly turned: readonly (readonly number[])[] } {
  /** How well a triangle faces its worst corner, and `TURNED` against the sum of its corners. */
  const facing = (a: number, b: number, c: number): number => {
    const [oa, ob, oc]: [number, number, number] = [3 * a, 3 * b, 3 * c];
    const ux: number = positions[ob]! - positions[oa]!;
    const uy: number = positions[ob + 1]! - positions[oa + 1]!;
    const uz: number = positions[ob + 2]! - positions[oa + 2]!;
    const vx: number = positions[oc]! - positions[oa]!;
    const vy: number = positions[oc + 1]! - positions[oa + 1]!;
    const vz: number = positions[oc + 2]! - positions[oa + 2]!;
    const wx: number = uy * vz - uz * vy;
    const wy: number = uz * vx - ux * vz;
    const wz: number = ux * vy - uy * vx;
    const size: number = hypotBinary64(wx, wy, wz) || Infinity;
    const da: number = (wx * normals[oa]! +
      wy * normals[oa +
      1]! +
      wz * normals[oa +
      2]!) /
      size;
    const db: number = (wx * normals[ob]! +
      wy * normals[ob +
      1]! +
      wz * normals[ob +
      2]!) /
      size;
    const dc: number = (wx * normals[oc]! +
      wy * normals[oc +
      1]! +
      wz * normals[oc +
      2]!) /
      size;
    // Both diagonals of a flat quad are equal, whatever the rounding.
    const area: number = wx * (normals[oa]! + normals[ob]! + normals[oc]!)
      + wy * (normals[oa + 1]! + normals[ob + 1]! + normals[oc + 1]!)
      + wz * (normals[oa + 2]! + normals[ob + 2]! + normals[oc + 2]!);
    return area > 0 ? Math.min(1, da, db, dc) : TURNED;
  };
  // Two quads along one line of the octree may lie between the same two cells.
  // Only one of them splits from the one cell to the other.
  const splits: Set<number> = new Set();
  const total: number = positions.length / 3;
  const keyOf = (a: number, b: number): number => Math.min(a, b) * total +
    Math.max(a, b);
  const indices: number[] = [];
  const turned: (readonly number[])[] = [];
  for (const face of faces) {
    const [a, b, c, d] = face as [number, number, number, number | undefined];
    if (d === undefined) {
      indices.push(a, b, c);
      if (facing(a, b, c) === TURNED) turned.push(face);
      continue;
    }
    const [one, two]: [number, number] = [keyOf(a, c), keyOf(b, d)];
    const [straight, across]: [number, number] = [
      Math.min(facing(a, b, c), facing(a, c, d)),
      Math.min(facing(b, c, d), facing(b, d, a)),
    ];
    const first: boolean = straight >= across
      ? !splits.has(one)
      : splits.has(two);
    splits.add(first ? one : two);
    if (first) indices.push(a, b, c, a, c, d);
    else indices.push(b, c, d, b, d, a);
    if ((first ? straight : across) === TURNED) turned.push(face);
  }
  return { indices, turned };
}

/** Below every score of a triangle that faces the surface, whose corners reach down to minus one. */
const TURNED: number = -2;
