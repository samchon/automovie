import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * List the corners of every triangle of a flat mesh that a flat convex shape meets, or none
 * where it lies beside the mesh. All lie in the plane of `x` and `z`.
 *
 * @param shape Its corners around once. One is a point and two are a line.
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
    if (!meet(corners.map((corner) => points[corner]!), shape)) continue;
    for (const corner of corners) met.add(corner);
  }
  return met;
}

/** Two convex shapes in a plane meet unless a side of one of them has the other beyond it. */
function meet(
  one: readonly IAutoMovieVector3[],
  other: readonly IAutoMovieVector3[],
): boolean {
  return ![one, other].some((shape) => shape.some((a, index) => {
    const b: IAutoMovieVector3 = shape[(index + 1) % shape.length]!;
    const across = ({ x, z }: IAutoMovieVector3): number => (b.z - a.z) * x - (b.x - a.x) * z;
    const mine: readonly number[] = one.map(across);
    const theirs: readonly number[] = other.map(across);
    return Math.max(...mine) < Math.min(...theirs) || Math.max(...theirs) < Math.min(...mine);
  }));
}
