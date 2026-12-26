import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * List the vertex indices of every triangle in a flat `XZ` mesh that intersects a convex
 * planar shape, or an empty set when the shape lies outside the mesh.
 *
 * Uses the separating-axis test over the edge normals of each triangle and of `shape`.
 *
 * @param points Planar vertices (`x`, `z`).
 * @param triangles Three vertex indices per triangle.
 * @param shape Corners of the convex shape around once (1 point, 2 for a segment, 3+ polygon).
 */
export function metPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  shape: readonly IAutoMovieVector3[],
): ReadonlySet<number> {
  const met: Set<number> = new Set();
  for (let first: number = 0; first < triangles.length; first += 3) {
    const corners: readonly number[] = [
      triangles[first]!,
      triangles[first + 1]!,
      triangles[first + 2]!,
    ];
    if (
      !meet(
        corners.map((corner: number): IAutoMovieVector3 => points[corner]!),
        shape,
      )
    )
      continue;
    for (const corner of corners) met.add(corner);
  }
  return met;
}

/** Separating-axis overlap test between two convex shapes in the `XZ` plane. */
function meet(
  one: readonly IAutoMovieVector3[],
  other: readonly IAutoMovieVector3[],
): boolean {
  return ![one, other].some((shape: readonly IAutoMovieVector3[]): boolean =>
    shape.some((a: IAutoMovieVector3, index: number): boolean => {
      const b: IAutoMovieVector3 = shape[(index + 1) % shape.length]!;
      const across = ({ x, z }: IAutoMovieVector3): number =>
        (b.z - a.z) * x - (b.x - a.x) * z;
      const mine: readonly number[] = one.map(across);
      const theirs: readonly number[] = other.map(across);
      return (
        Math.max(...mine) < Math.min(...theirs) ||
        Math.max(...theirs) < Math.min(...mine)
      );
    }),
  );
}
