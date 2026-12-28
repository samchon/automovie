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
  // The four candidates for a quad all use the same corner data.
  const points = new Float64Array(12);
  const directions = new Float64Array(12);
  /** How well a triangle faces its worst corner, and `TURNED` against the sum of its corners. */
  const facing = (oa: number, ob: number, oc: number, score: boolean): number => {
    const ux: number = points[ob]! - points[oa]!;
    const uy: number = points[ob + 1]! - points[oa + 1]!;
    const uz: number = points[ob + 2]! - points[oa + 2]!;
    const vx: number = points[oc]! - points[oa]!;
    const vy: number = points[oc + 1]! - points[oa + 1]!;
    const vz: number = points[oc + 2]! - points[oa + 2]!;
    const wx: number = uy * vz - uz * vy;
    const wy: number = uz * vx - ux * vz;
    const wz: number = ux * vy - uy * vx;
    // Both diagonals of a flat quad are equal, whatever the rounding.
    const area: number = wx * (directions[oa]! + directions[ob]! + directions[oc]!)
      + wy * (directions[oa + 1]! + directions[ob + 1]! + directions[oc + 1]!)
      + wz * (directions[oa + 2]! + directions[ob + 2]! + directions[oc + 2]!);
    if (!(area > 0)) return TURNED;
    if (!score) return 1;
    const size: number = hypotBinary64(wx, wy, wz) || Infinity;
    return Math.min(
      1,
      (wx * directions[oa]! + wy * directions[oa + 1]! + wz * directions[oa + 2]!) / size,
      (wx * directions[ob]! + wy * directions[ob + 1]! + wz * directions[ob + 2]!) / size,
      (wx * directions[oc]! + wy * directions[oc + 1]! + wz * directions[oc + 2]!) / size,
    );
  };
  // Two quads along one line of the octree may lie between the same two cells, and a quad
  // diagonal must not duplicate an existing boundary edge of another face.
  const splits: Set<number> = new Set();
  const total: number = positions.length / 3;
  const keyOf = (a: number, b: number): number => Math.min(a, b) * total +
    Math.max(a, b);
  for (const face of faces) {
    const len: number = face.length;
    for (let i: number = 0; i < len; ++i)
      splits.add(keyOf(face[i]!, face[i + 1 === len ? 0 : i + 1]!));
  }
  const indices: number[] = [];
  const turned: (readonly number[])[] = [];
  for (const face of faces) {
    const [a, b, c, d] = face as [number, number, number, number | undefined];
    for (let i = 0; i < face.length; ++i) {
      const start = 3 * face[i]!;
      for (let axis = 0; axis < 3; ++axis) {
        points[3 * i + axis] = positions[start + axis]!;
        directions[3 * i + axis] = normals[start + axis]!;
      }
    }
    if (d === undefined) {
      indices.push(a, b, c);
      if (facing(0, 3, 6, false) === TURNED) turned.push(face);
      continue;
    }
    const [one, two]: [number, number] = [keyOf(a, c), keyOf(b, d)];
    const [straight, across]: [number, number] = [
      Math.min(facing(0, 3, 6, true), facing(0, 6, 9, true)),
      Math.min(facing(3, 6, 9, true), facing(3, 9, 0, true)),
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
