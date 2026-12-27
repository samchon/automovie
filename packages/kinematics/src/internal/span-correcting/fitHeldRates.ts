import { factorRows } from "../pose-solve/factorRows";

/**
 * Minimise integrated squared acceleration with the poses, end rates and
 * instantaneous contact velocities fixed. Input vectors use one physical
 * unit and one entry per joint. Each interior second owns its own rows.
 *
 * Write each rate as its old rate plus a combination of directions that
 * preserve every row. The Hermite equations have diagonal 2/h + 2/k and
 * neighbours 1/h and 1/k, for interval lengths h and k. In these directions
 * the neighbours become blocks of dot products. Eliminate one block at a
 * time, keeping only its solution and its response to the next block.
 *
 * Return null on rank ambiguity or a lost constraint. The caller checks
 * the peak acceleration and limits of each resulting composed curve.
 */
export function fitHeldRates(
  seconds: ArrayLike<number>,
  values: readonly Float64Array[],
  rates: readonly Float64Array[],
  rows: readonly (readonly Float64Array[])[],
): readonly Float64Array[] | null {
  const last = seconds.length - 1;
  if (last < 2) return rates;
  const width = rates[0]!.length;
  const blocks: IBlock[] = [];
  let basis = directions(rows[1]!, width);
  for (let i = 1; i < last; ++i) {
    const n = basis.length;
    const left = 1 / (seconds[i]! - seconds[i - 1]!);
    const right = 1 / (seconds[i + 1]! - seconds[i]!);
    const diagonal = 2 * (left + right);
    const residual = rates[i]!.map((rate, j) =>
      left * (3 * left * (values[i]![j]! - values[i - 1]![j]!) - rates[i - 1]![j]!) +
      right * (3 * right * (values[i + 1]![j]! - values[i]![j]!) - rates[i + 1]![j]!) -
      diagonal * rate);
    const matrix = new Float64Array(n * n);
    const before = blocks.at(-1);
    const rhs = Float64Array.from(basis, (axis, j) => {
      matrix[j * n + j] = diagonal;
      if (!before) return dot(axis, residual);
      const lower = Float64Array.from(before.basis, (prior) => left * dot(axis, prior));
      for (const [k, column] of before.response.entries())
        matrix[j * n + k] = matrix[j * n + k]! - dot(lower, column);
      return dot(axis, residual) - dot(lower, before.answer);
    });
    const factor = factorRows(matrix, n);
    if (factor.repeats.includes(1)) return null;
    const next = i + 1 === last ? [] : directions(rows[i + 1]!, width);
    const response = next.map((axis) =>
      factor.solve(Float64Array.from(basis, (own) => right * dot(own, axis))),
    );
    blocks.push({ basis, response, answer: factor.solve(rhs) });
    basis = next;
  }
  const result = [...rates];
  for (let i = last - 1; i > 0; --i) {
    const { answer, basis: axes, response } = blocks[i - 1]!;
    for (const [j, column] of response.entries())
      subtract(answer, column, blocks[i]!.answer[j]!);
    const rate = rates[i]!.slice();
    for (const [j, axis] of axes.entries()) subtract(rate, axis, -answer[j]!);
    // Compare the actual rounded changes in the units of the original rows.
    const delta = rate.map((value, j) => value - rates[i]![j]!);
    for (const row of rows[i]!) {
      // Include rounding of the two stored rates as well as the dot product.
      // A small row must not buy a large displacement in its own units.
      const size = row.reduce((sum, entry, j) =>
        sum + Math.abs(entry) * (Math.abs(rate[j]!) + Math.abs(rates[i]![j]!)), 0);
      const error = Math.abs(dot(row, delta));
      if (error <= 1e-9 && error <= (width +
        2) * Number.EPSILON * size)
        continue;
      return null;
    }
    result[i] = rate;
  }
  return result;
}

interface IBlock {
  readonly basis: readonly Float64Array[];
  readonly response: readonly Float64Array[];
  readonly answer: Float64Array;
}

/** Complete the row space with orthogonal coordinate directions. */
function directions(
  rows: readonly Float64Array[],
  width: number,
): Float64Array[] {
  const basis: Float64Array[] = [];
  const add = (vector: Float64Array): void => {
    const scale = vector.reduce(
      (largest, value) => Math.max(largest, Math.abs(value)),
      0,
    );
    if (scale === 0) return;
    for (let j = 0; j < width; ++j) vector[j] = vector[j]! / scale;
    const length = Math.sqrt(dot(vector, vector));
    for (let pass = 0; pass < 2; ++pass)
      for (const axis of basis) subtract(vector, axis, dot(axis, vector));
    const left = Math.sqrt(dot(vector, vector));
    // Reject roundoff at a repeated direction. Check every original row again after solving.
    if (left > width * Number.EPSILON * length)
      basis.push(vector.map((entry) => entry / left));
  };
  for (const row of rows) add(row.slice());
  const held = basis.length;
  for (let j = 0; j < width && basis.length < width; ++j) {
    const axis = new Float64Array(width);
    axis[j] = 1;
    add(axis);
  }
  return basis.slice(held);
}

function dot(a: Float64Array, b: Float64Array): number {
  return a.reduce((sum, entry, j) => sum + entry * b[j]!, 0);
}

function subtract(a: Float64Array, b: Float64Array, scale: number): void {
  for (let j = 0; j < a.length; ++j) a[j] = a[j]! - scale * b[j]!;
}
