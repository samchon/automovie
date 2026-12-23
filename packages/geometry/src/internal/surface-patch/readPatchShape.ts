/**
 * Sum of the squared principal curvatures at the free vertices, `h^2 - 2 K`
 * with the curvature sum `h` and the Gauss curvature `K`, which is the missing
 * angle over the vertex's area.
 */
export function readPatchShape(
  fixed: number,
  areas: Float64Array,
  sums: Float64Array,
  turn: Float64Array,
): Float64Array {
  // Two real curvatures of sum h have squares that add to h^2 / 2 at least.
  return turn.map((angle, v) =>
    v < fixed
      ? 0
      : Math.max(sums[v]! ** 2 / 2, sums[v]! ** 2 - (2 * angle) / areas[v]!),
  );
}
