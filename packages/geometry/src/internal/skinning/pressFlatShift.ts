/** Share of the size of the squared matrix that keeps the inverse finite. Beside it the answer differs from the exact one by that share. */
const DAMPING: number = 1e-12;

/**
 * Write the shortest vector that a matrix without an inverse takes nearest to a given one (Levenberg 1944).
 *
 * @param m Row-major, nine numbers from `base` on.
 * @returns Whether the matrix takes it there, to a billionth of its length.
 */
export function pressFlatShift(m: Float64Array, base: number, x: number, y: number, z: number, out: Float64Array, at: number): boolean {
  const entry = (row: number, column: number): number => m[base + 3 * row + column]!;
  const product = (one: number, other: number): number => entry(0, one) * entry(0, other) + entry(1, one) * entry(1, other) + entry(2, one) * entry(2, other);
  const size: number = product(0, 0) + product(1, 1) + product(2, 2);
  out[at] = 0;
  out[at + 1] = 0;
  out[at + 2] = 0;
  const length: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return length === 0;
  const a: number = product(0, 0) / size + DAMPING, b: number = product(0, 1) / size, c: number = product(0, 2) / size;
  const d: number = product(1, 1) / size + DAMPING, e: number = product(1, 2) / size, f: number = product(2, 2) / size + DAMPING;
  const right = (column: number): number => (entry(0, column) * x + entry(1, column) * y + entry(2, column) * z) / size;
  // The factors of Cholesky keep what a determinant of about 1e-24 would lose.
  const l00: number = Math.sqrt(a), l10: number = b / l00, l20: number = c / l00;
  const l11: number = Math.sqrt(Math.max(DAMPING, d - l10 * l10)), l21: number = (e - l20 * l10) / l11;
  const l22: number = Math.sqrt(Math.max(DAMPING, f - l20 * l20 - l21 * l21));
  const u: number = right(0) / l00, v: number = (right(1) - l10 * u) / l11, w: number = (right(2) - l20 * u - l21 * v) / l22;
  out[at + 2] = w / l22;
  out[at + 1] = (v - l21 * out[at + 2]!) / l11;
  out[at] = (u - l10 * out[at + 1]! - l20 * out[at + 2]!) / l00;
  const left = (row: number): number => entry(row, 0) * out[at]! + entry(row, 1) * out[at + 1]! + entry(row, 2) * out[at + 2]!;
  const [p, q, r]: readonly [number, number, number] = [left(0) - x, left(1) - y, left(2) - z];
  return Math.sqrt(p * p + q * q + r * r) <= 1e-9 * length;
}
