/**
 * Measure how much of a closed surface lies below a plane.
 *
 * Between each triangle and the plane stands a prism whose signed volume is the depth over the area that
 * the triangle shows along the normal. The prisms of all triangles add up to what lies below, whether
 * the surface is convex or hollow.
 *
 * @param triangles Nine numbers each, outward, in metres.
 * @param normal Unit normal of the plane, up.
 * @param height Where the plane crosses its normal through the origin, metres.
 * @returns Cubic metres, below 0 for a surface that is seen from inside.
 */
export function measureBelow(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
  height: number,
): number {
  let volume: number = 0;
  for (let at: number = 0; at < triangles.length; at += 9) {
    const [a, b, c]: readonly number[] = [at, at + 3, at + 6].map(
      (corner) =>
        height -
        nx! * triangles[corner]! -
        ny! * triangles[corner + 1]! -
        nz! * triangles[corner + 2]!,
    );
    if (a! <= 0 && b! <= 0 && c! <= 0) continue;
    const [ux, uy, uz, vx, vy, vz]: readonly number[] = [3, 4, 5, 6, 7, 8].map(
      (one) => triangles[at + one]! - triangles[at + (one % 3)]!,
    );
    const shown: number =
      (nx! * (uy! * vz! - uz! * vy!) +
        ny! * (uz! * vx! - ux! * vz!) +
        nz! * (ux! * vy! - uy! * vx!)) /
      2;
    volume -= shown * meanDepth(a!, b!, c!);
  }
  return volume;
}

/** The mean over a triangle of its depth where it lies below, from the depths of its corners. */
function meanDepth(a: number, b: number, c: number): number {
  const [low, middle, high]: readonly number[] = [a, b, c].sort(
    (one, other) => one - other,
  );
  if (low! >= 0) return (a + b + c) / 3;
  return middle! <= 0
    ? high! ** 2 * (high! / (3 * (high! - low!) * (high! - middle!)))
    : (a + b + c) / 3 -
        low! ** 2 * (low! / (3 * (low! - middle!) * (low! - high!)));
}
