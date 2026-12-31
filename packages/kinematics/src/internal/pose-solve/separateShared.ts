import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { factorRows } from "./factorRows";
import { findGroup } from "./findGroup";

/**
 * Solve one connected set of rows by eliminating the columns that few of them read.
 *
 * With the shared columns `N` of weights `W` left out, the matrix of the rows falls apart into the
 * blocks `D` of its branches. Then `(D + N W^-1 N^T) x = b` has the answer `x = D^-1 (b - N y)` with
 * `(W + N^T D^-1 N) y = N^T D^-1 b`, where `y` is what the shared columns move. So each branch is
 * factored at its own size, and one small matrix joins them.
 *
 * The columns are cut where the counted work is least. Nothing is given where the whole band costs no
 * more, or where a branch has too few columns of its own or stands too near a dependent row to prove
 * that no row repeats others. Each answer is checked on the original rows. One that fails is corrected
 * once, and then the whole matrix answers.
 *
 * @param props.rows Numbers of the connected rows, rising.
 * @param props.band Half-bandwidth of their matrix in this order.
 * @param props.factor Factors the whole matrix.
 * @returns The solve for one right side in the order of the rows, or `null` for the whole matrix.
 * @reference [Hager, 1989](https://doi.org/10.1137/1031049): the inverse of a matrix changed by a product of low rank.
 * @reference [Oettli and Prager, 1964](https://doi.org/10.1007/BF01386090): a residual within a share of the added terms belongs to an equation changed by that share.
 */
export function separateShared(props: {
  readonly rows: readonly number[];
  readonly band: number;
  readonly indices: readonly Int32Array[];
  readonly values: readonly Float64Array[];
  readonly scaled: readonly Float64Array[];
  readonly weights: Float64Array;
  readonly diagonal: Float64Array | undefined;
  readonly factor: () => ReturnType<typeof factorRows>;
  readonly work?: IAutoMovieWorkObserver;
}): ((right: Float64Array) => Float64Array) | null {
  const { rows, band, weights, factor } = props;
  const n: number = rows.length;
  const columns: readonly IColumn[] = listColumns(props);
  const extra: Float64Array = Float64Array.from(rows, (row) => props.diagonal?.[row] ?? 0);
  const cut: number | null = chooseCut(columns, extra, band);
  if (cut === null) return null;
  const shared: readonly IColumn[] = columns.slice(cut);
  const branches: IBranches = orderBranches(columns.slice(0, cut), n);

  // Each branch lies whole within the band of the largest one.
  const { place, branch, count, widest } = branches;
  const reach: number = widest - 1;
  const matrix: Float64Array = new Float64Array(n * widest);
  let trace: number = 0;
  // What a row has for itself alone goes first, so it adds up alike as a column and on the diagonal.
  for (let row: number = 0; row < n; ++row) {
    matrix[(place[row]! + 1) * reach + place[row]!] = extra[row]!;
    trace += extra[row]!;
  }
  for (const [index, column] of columns.entries())
    for (const [i, row] of column.rows.entries()) {
      trace += column.values[i]! * column.scaled[i]!;
      if (index >= cut) continue;
      for (let j: number = 0; j <= i; ++j) {
        const at: number = (place[row]! + 1) * reach + place[column.rows[j]!]!;
        matrix[at] = matrix[at]! + column.values[j]! * column.scaled[i]!;
      }
    }
  const own: ReturnType<typeof factorRows> = factorRows(matrix, n, reach, props.work);
  if (own.repeats.includes(1)) return null;
  const solveOwn = (right: Float64Array): Float64Array => {
    const ordered: Float64Array = new Float64Array(n);
    for (let row: number = 0; row < n; ++row) ordered[place[row]!] = right[row]!;
    const answer: Float64Array = own.solve(ordered);
    return ordered.map((_, row) => answer[place[row]!]!);
  };

  // The trace of the inverse of a branch bounds its least eigenvalue from below, and so that of the
  // whole matrix. Its trace bounds the greatest one from above. A pivot is no less than the least one,
  // so ample room above the threshold of `factorRows` proves that no row repeats others.
  const inverse: Float64Array = new Float64Array(count);
  for (let turn: number = 0; turn < widest; ++turn) {
    const unit: Float64Array = Float64Array.from(rows, (_, row) => branches.turn[row] === turn ? 1 : 0);
    const answer: Float64Array = solveOwn(unit);
    for (let row: number = 0; row < n; ++row)
      if (unit[row] === 1) inverse[branch[row]!] = inverse[branch[row]!]! + answer[row]!;
  }
  if (inverse.some((one) => one * Math.sqrt(Number.EPSILON) * trace >= 1)) return null;

  const last: number = shared.length - 1;
  const joint: Float64Array = new Float64Array(shared.length * shared.length);
  for (const [j, column] of shared.entries()) {
    const right: Float64Array = new Float64Array(n);
    for (const [i, row] of column.rows.entries()) right[row] = column.values[i]!;
    const answer: Float64Array = solveOwn(right);
    for (let i: number = j; i <= last; ++i)
      joint[(i + 1) * last + j] = dot(shared[i]!, answer) + (i === j ? weights[column.column]! : 0);
  }
  const common: ReturnType<typeof factorRows> = factorRows(joint, shared.length, last, props.work);
  if (common.repeats.includes(1)) return null;

  const solve = (right: Float64Array): Float64Array => {
    const first: Float64Array = solveOwn(right);
    const moved: Float64Array = common.solve(Float64Array.from(shared, (column) => dot(column, first)));
    const left: Float64Array = right.slice();
    for (const [i, column] of shared.entries())
      for (const [k, row] of column.rows.entries())
        left[row] = left[row]! - column.values[k]! * moved[i]!;
    return solveOwn(left);
  };
  /** What an answer leaves of the original rows, or `null` where that is within their rounding. */
  const rest = (right: Float64Array, answer: Float64Array): Float64Array | null => {
    const left: Float64Array = right.slice();
    const size: Float64Array = right.map(Math.abs);
    const take = (row: number, term: number, added: number): void => {
      left[row] = left[row]! - term;
      size[row] = size[row]! + added;
    };
    for (let row: number = 0; row < n; ++row) {
      const term: number = extra[row]! * answer[row]!;
      take(row, term, Math.abs(term));
    }
    for (const column of columns) {
      let pull: number = 0;
      // Rows can cancel in a shared column. Their rounding is that of the terms and not of what is left.
      let added: number = 0;
      for (const [k, row] of column.rows.entries()) {
        const term: number = column.scaled[k]! * answer[row]!;
        pull += term;
        added += Math.abs(term);
      }
      for (const [k, row] of column.rows.entries())
        take(row, column.values[k]! * pull, Math.abs(column.values[k]!) * added);
    }
    return left.every((one, row) =>
      size[row]! < Infinity && Math.abs(one) <= (16 + 4 * n) * Number.EPSILON * size[row]!)
      ? null
      : left;
  };
  let whole: ReturnType<typeof factorRows> | undefined;
  return (right) => {
    if (whole) return whole.solve(right);
    const answer: Float64Array = solve(right);
    const left: Float64Array | null = rest(right, answer);
    if (left === null) return answer;
    const more: Float64Array = solve(left);
    const better: Float64Array = answer.map((one, row) => one + more[row]!);
    if (rest(right, better) === null) return better;
    whole = factor();
    return whole.solve(right);
  };
}

/** A column with the rows that read it, by their places among the connected ones. */
interface IColumn {
  readonly column: number;
  readonly rows: number[];
  readonly values: number[];
  readonly scaled: number[];
}

/** The rows of each branch side by side. */
interface IBranches {
  readonly count: number;

  /** Rows of the largest branch. */
  readonly widest: number;

  /** Number of the branch of each row. */
  readonly branch: Int32Array;

  /** Number of each row within its branch. */
  readonly turn: Int32Array;

  /** Place of each row when the branches follow each other. */
  readonly place: Int32Array;
}

/** List the columns, those that the fewest rows read first. The first one of equal ones goes last, as roots come first. */
function listColumns(props: Pick<Parameters<typeof separateShared>[0], "rows" | "indices" | "values" | "scaled">): readonly IColumn[] {
  const found: Map<number, IColumn> = new Map();
  for (const [place, row] of props.rows.entries())
    for (const [i, column] of props.indices[row]!.entries()) {
      let own: IColumn | undefined = found.get(column);
      if (own === undefined) found.set(column, own = { column, rows: [], values: [], scaled: [] });
      own.rows.push(place);
      own.values.push(props.values[row]![i]!);
      own.scaled.push(props.scaled[row]![i]!);
    }
  return Array.from(found.values()).sort((a, b) =>
    a.rows.length - b.rows.length || b.column - a.column);
}

/**
 * Choose how many of the columns stay with their branches.
 *
 * Taking them back one by one only joins branches, so one pass counts the work of every cut. A branch
 * needs a column of its own for each row, or its block is singular whatever its numbers are.
 */
function chooseCut(
  columns: readonly IColumn[],
  extra: Float64Array,
  band: number,
): number | null {
  const n: number = extra.length;
  const parent: Int32Array = Int32Array.from(extra, (_, row) => row);
  const size: Int32Array = new Int32Array(n).fill(1);
  const spare: Int32Array = Int32Array.from(extra, (one) => one > 0 ? 0 : -1);
  let short: number = spare.reduce((sum, one) => one < 0 ? sum + 1 : sum, 0);
  let widest: number = 1;
  let squares: number = n;
  let cubes: number = n;
  let best: number | null = null;
  // Multiplications of the whole band, without those that make its matrix.
  const ends: number = Math.min(n - 1, band);
  let least: number = ends * (ends + 1) * (ends + 2) / 6 + (n - 1 - ends) * band * (band + 1) / 2 + n * (band + 1);
  for (let cut: number = 0; cut < columns.length; ++cut) {
    const shared: number = columns.length - cut;
    // A column of one row joins nothing, so leaving it out could only cost.
    if (columns[cut]!.rows.length > 1 && short === 0 && n * widest + shared * shared < n * (band + 1)) {
      const work: number = cubes / 6 + (widest + shared + 2) * squares +
        shared * (shared + 1) * (n / 2 + shared / 6);
      if (work < least) {
        least = work;
        best = cut;
      }
    }
    const { rows } = columns[cut]!;
    const root: number = findGroup(parent, rows[0]!);
    for (const row of rows) {
      const other: number = findGroup(parent, row);
      if (other === root) continue;
      const [a, b]: readonly [number, number] = [size[root]!, size[other]!];
      squares += 2 * a * b;
      cubes += 3 * a * b * (a + b);
      short -= (spare[root]! < 0 ? 1 : 0) + (spare[other]! < 0 ? 1 : 0);
      parent[other] = root;
      size[root] = a + b;
      spare[root] = spare[root]! + spare[other]!;
      if (spare[root]! < 0) ++short;
      widest = Math.max(widest, a + b);
    }
    if (spare[root] === -1) --short;
    spare[root] = spare[root]! + 1;
  }
  return best;
}

function orderBranches(columns: readonly IColumn[], n: number): IBranches {
  const parent: Int32Array = Int32Array.from({ length: n }, (_, row) => row);
  for (const { rows } of columns)
    for (const row of rows) parent[findGroup(parent, row)] = findGroup(parent, rows[0]!);
  const numbers: Map<number, number> = new Map();
  const branch: Int32Array = new Int32Array(n);
  const turn: Int32Array = new Int32Array(n);
  const sizes: number[] = [];
  for (let row: number = 0; row < n; ++row) {
    const root: number = findGroup(parent, row);
    let number: number | undefined = numbers.get(root);
    if (number === undefined) {
      number = sizes.length;
      numbers.set(root, number);
      sizes.push(0);
    }
    branch[row] = number;
    turn[row] = sizes[number]!;
    ++sizes[number]!;
  }
  const first: number[] = [];
  let at: number = 0;
  for (const size of sizes) {
    first.push(at);
    at += size;
  }
  return {
    count: sizes.length,
    widest: Math.max(...sizes),
    branch,
    turn,
    place: turn.map((one, row) => first[branch[row]!]! + one),
  };
}

function dot({ rows, values }: IColumn, right: Float64Array): number {
  let sum: number = 0;
  for (const [i, row] of rows.entries()) sum += values[i]! * right[row]!;
  return sum;
}
