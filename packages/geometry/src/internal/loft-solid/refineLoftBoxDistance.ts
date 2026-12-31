/**
 * Bound squared distance to a patch inside both a box and an oriented slab.
 *
 * For any patch point p, let v = query - p. Choose the slab normal u toward
 * the query, with length at most one. For 0 <= g <= u dot v, expanding the
 * square gives |v|² >= g² + |v - g u|². The second term is at least the
 * squared distance from the shifted query to the box.
 */
export function refineLoftBoxDistance(
  slabs: Float64Array,
  s: number,
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
  box: number,
  best: number,
): number {
  const ux: number = slabs[s]!;
  const uy: number = slabs[s + 1]!;
  const uz: number = slabs[s + 2]!;
  const qx: number = ux * x;
  const qy: number = uy * y;
  const qz: number = uz * z;
  const dot: number = qx + qy + qz;
  const lo: number = slabs[s + 3]!;
  const hi: number = slabs[s + 4]!;
  const raw: number = dot < lo ? lo - dot : dot - hi;
  if (raw <= 0 || raw * raw <= box) return box;
  // Round down for three products, two sums and the gap subtraction.
  const gap: number = raw - (8 * Number.EPSILON *
    (Math.abs(qx) + Math.abs(qy) + Math.abs(qz) + raw) + 8 * Number.MIN_VALUE);
  if (gap <= 0) return box;
  const square: number = gap * gap;
  const slab: number = square * (1 - 4 * Number.EPSILON);
  // Fall back to the box on overflow of the squared gap.
  if (square === Infinity) return box;
  if (slab > best) return slab;
  // Subtract world coordinates first. Each shifted difference then loses
  // at most 4 eps times (gap + absolute difference). Squaring and summing
  // three such terms costs at most 64 eps of the total, plus underflow.
  const shift: number = dot < lo ? -gap : gap;
  const k: number = 6 * node;
  const sx: number = shift * ux;
  const sy: number = shift * uy;
  const sz: number = shift * uz;
  const ax: number = bounds[k]! - x + sx;
  const bx: number = x - bounds[k + 3]! - sx;
  const dx: number = ax > 0 ? (bx > ax ? bx : ax) : (bx > 0 ? bx : 0);
  const ay: number = bounds[k + 1]! - y + sy;
  const by: number = y - bounds[k + 4]! - sy;
  const dy: number = ay > 0 ? (by > ay ? by : ay) : (by > 0 ? by : 0);
  const az: number = bounds[k + 2]! - z + sz;
  const bz: number = z - bounds[k + 5]! - sz;
  const dz: number = az > 0 ? (bz > az ? bz : az) : (bz > 0 ? bz : 0);
  const lower: number = (square + dx * dx + dy * dy + dz * dz) *
    (1 - 64 * Number.EPSILON) - 16 * Number.MIN_VALUE;
  return lower > box && lower < Infinity ? lower : box;
}
