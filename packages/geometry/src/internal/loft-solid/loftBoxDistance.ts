/** Squared distance from `(x, y, z)` to BVH node AABB `node`. */
export function loftBoxDistance(
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
): number {
  const k: number = 6 * node;
  const lx: number = bounds[k]!;
  const hx: number = bounds[k + 3]!;
  const dx: number = x < lx ? lx - x : x > hx ? x - hx : 0;
  const ly: number = bounds[k + 1]!;
  const hy: number = bounds[k + 4]!;
  const dy: number = y < ly ? ly - y : y > hy ? y - hy : 0;
  const lz: number = bounds[k + 2]!;
  const hz: number = bounds[k + 5]!;
  const dz: number = z < lz ? lz - z : z > hz ? z - hz : 0;
  return dx * dx + dy * dy + dz * dz;
}
