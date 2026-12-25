/**
 * Write the shortest vector that a matrix without an inverse takes nearest to a given one.
 *
 * The matrix is taken apart into directions that it reaches, by orthogonalisation with the
 * greatest column first (Businger and Golub 1965), and its rows along them once more. Neither
 * squares the matrix, so the answer keeps all digits that the matrix gives.
 *
 * @param m Row-major, nine numbers from `base` on.
 * @returns Whether the matrix takes it there, to a billionth of its length.
 */
export function pressFlatShift(
  m: Float64Array,
  base: number,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): boolean {
  const columns: number[][] = [0, 1, 2].map((column) =>
    [0, 1, 2].map((row) => m[base + 3 * row + column]!),
  );
  const size: number = Math.sqrt(
    columns.reduce((sum, column) => sum + dot(column, column), 0),
  );
  out[at] = 0;
  out[at + 1] = 0;
  out[at + 2] = 0;
  const wanted: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return wanted === 0;

  // The directions that the matrix reaches, its rows along them, and the share of the shift along each.
  const reached: number[][] = [];
  const rows: number[][] = [];
  const shares: number[] = [];
  const rest: number[] = [x, y, z];
  while (reached.length < 3) {
    const greatest: number[] = columns.reduce((one, other) =>
      dot(other, other) > dot(one, one) ? other : one,
    );
    if (Math.sqrt(dot(greatest, greatest)) <= FLAT * size) break;
    const direction: number[] = scaled(greatest, 1);
    // A column that was nearly used up has lost digits against the directions before it.
    for (const other of reached) take(direction, other, dot(direction, other));
    const unit: number[] = scaled(
      direction,
      1 / Math.sqrt(dot(direction, direction)),
    );
    rows.push(
      columns.map((column): number => {
        const along: number = dot(column, unit);
        take(column, unit, along);
        return along;
      }),
    );
    shares.push(dot(rest, unit));
    take(rest, unit, shares[shares.length - 1]!);
    reached.push(unit);
  }

  // The shortest vector lies in the span of the rows.
  const span: number[][] = [];
  const parts: number[] = [];
  for (const [i, row] of rows.entries()) {
    const own: number[] = scaled(row, 1);
    let share: number = shares[i]!;
    for (const [k, other] of span.entries()) {
      const along: number = dot(own, other);
      take(own, other, along);
      share -= along * parts[k]!;
    }
    const length: number = Math.sqrt(dot(own, own));
    span.push(scaled(own, 1 / length));
    parts.push(share / length);
  }
  for (let d: number = 0; d < 3; ++d)
    out[at +
      d] =
      span.reduce((sum, direction, k) => sum + parts[k]! * direction[d]!, 0);

  const missed = (row: number, value: number): number =>
    m[base +
      3 * row]! * out[at]! + m[base +
      3 * row +
      1]! * out[at +
      1]! + m[base +
      3 * row +
      2]! * out[at +
      2]! -
      value;
  const [p, q, r]: readonly [number, number, number] = [
    missed(0, x),
    missed(1, y),
    missed(2, z),
  ];
  // Golub & Van Loan (2013 §5.2.8) modified Gram-Schmidt least-squares residual
  // check: relative L2 residual `<= 1e-9 * wanted` (dimensionless share of target
  // displacement norm across any metre scale).
  return Math.sqrt(p * p + q * q + r * r) <= 1e-9 * wanted;
}

/**
 * Relative column-independence cutoff (`1e-6`, dimensionless share of matrix
 * scale; Golub & Van Loan 2013 §5.2.8) below which a residual column vanishes.
 */
const FLAT: number = 1e-6;

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function scaled(a: readonly number[], factor: number): number[] {
  return a.map((value) => value * factor);
}

/** Take a share of a direction away from a vector. */
function take(
  from: number[],
  direction: readonly number[],
  share: number,
): void {
  for (let d: number = 0; d < 3; ++d) from[d]! -= share * direction[d]!;
}
