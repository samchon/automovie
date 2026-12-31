/** The squared distance to a node's box, zero inside it. */
export function surfaceBoxDistance(box: Float64Array, node: number, x: number, y: number, z: number): number {
  const at: number = 6 * node;
  const dx: number = Math.max(box[at]! - x, 0, x - box[at + 3]!);
  const dy: number = Math.max(box[at + 1]! - y, 0, y - box[at + 4]!);
  const dz: number = Math.max(box[at + 2]! - z, 0, z - box[at + 5]!);
  const square: number = dx * dx + dy * dy + dz * dz;
  // One difference per axis, its square and two sums. Round below the
  // exact distance even when a product becomes subnormal or overflows.
  return square === Infinity ? Number.MAX_VALUE :
    Math.max(0, square - (8 * Number.EPSILON * square + 8 * Number.MIN_VALUE));
}
