import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * List the points of a flat mesh by which a flat convex shape holds it: the corners of
 * every triangle that the shape touches. All lie in the plane of `x` and `z`.
 *
 * A shape beside the mesh touches none. Then the point nearest to each of its corners
 * holds, as at the rim to which a handle is sewn.
 *
 * @param shape Its corners around once. One is a point and two are a line.
 */
export function touchedPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  shape: readonly IAutoMovieVector3[],
): Uint32Array {
  const held: Set<number> = new Set();
  for (let first: number = 0; first < triangles.length; first += 3) {
    const corners: readonly number[] = [
      triangles[first]!,
      triangles[first + 1]!,
      triangles[first + 2]!,
    ];
    if (meet(corners.map((corner) => points[corner]!), shape))
      for (
      const corner of
      corners
    )
      held.add(corner);
  }
  if (held.size === 0)
    for (const corner of shape) {
      const far: readonly number[] = points.map(
        ({ x, z }) => (x - corner.x) ** 2 + (z - corner.z) ** 2,
      );
      held.add(
        far.reduce((best, one, index) => one < far[best]! ? index : best, 0),
      );
    }
  return Uint32Array.from([...held].sort((a, b) => a - b));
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
