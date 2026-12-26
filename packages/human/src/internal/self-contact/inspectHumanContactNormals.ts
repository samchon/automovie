import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Compare directions only after proving that the three posed positions equal
 * their neutral values. A normal edit cannot prove a geometric defect.
 */
export function inspectHumanContactNormals(
  indices: readonly number[],
  rest: ArrayLike<number>,
  posed: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  edited: ArrayLike<number>,
): boolean | null {
  if (normals === null || edited.length !== normals.length) return null;
  let changed: boolean = false;
  for (const vertex of indices) {
    const offset: number = 3 * vertex;
    for (let axis: number = 0; axis < 3; ++axis)
      if (rest[offset + axis] !== posed[offset + axis]) return null;
    const x: number = normals[offset]!;
    const y: number = normals[offset + 1]!;
    const z: number = normals[offset + 2]!;
    const u: number = edited[offset]!;
    const v: number = edited[offset + 1]!;
    const w: number = edited[offset + 2]!;
    const a: number = AutoMovieGeometryMath.hypot(x, y, z);
    const b: number = AutoMovieGeometryMath.hypot(u, v, w);
    // Detects arithmetic overflow in Euclidean normal magnitudes.
    if (a === Infinity || b === Infinity || a === 0 || b === 0) return null;
    if (x / a !== u / b || y / a !== v / b || z / a !== w / b) changed = true;
  }
  return changed;
}
