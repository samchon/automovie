import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { findGroup } from "./findGroup";

/**
 * Factor a symmetric matrix by Cholesky and leave out each row that repeats earlier ones.
 *
 * Factor each connected block separately. A derivative that is negligible on the scale
 * of its block goes last, so roundoff in an earlier row cannot claim the only direction
 * of a later one. Keep such a row if it still has an independent direction.
 *
 * A row that says the same as others does no harm and gets no load. Whether it can hold is
 * not told here, because the pose is measured afterwards.
 *
 * @param matrix Square rows, or lower rows ending at the diagonal when packed.
 * @param packed Number of lower diagonals below the main diagonal in packed rows.
 */
export function factorRows(
  matrix: Float64Array,
  size: number,
  packed?: number,
  work?: IAutoMovieWorkObserver,
): IRowFactor {
  const repeats: Uint8Array = new Uint8Array(size);
  if (size === 0)
    return { repeats, solve: (): Float64Array => new Float64Array(0) };

  const read: IEntry = packed === undefined
    ? (i, j) => matrix[i * size + j]!
    : (i, j) => Math.abs(i - j) > packed
      ? 0
      : matrix[(Math.max(i, j) + 1) * packed + Math.min(i, j)]!;
  let band: number = 0;
  // Find connected components over non-zero lower-triangle entries without reordering rows.
  const parent: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; ++i) parent[i] = i;
  let edges: number = 0;
  for (let row: number = 1; row < size; ++row) {
    const first: number = packed === undefined ? 0 : Math.max(0, row - packed);
    for (let column: number = first; column < row; ++column) {
      if (read(row, column) === 0) continue;
      band = Math.max(band, row - column);
      const ra: number = findGroup(parent, row);
      const rb: number = findGroup(parent, column);
      if (ra !== rb) {
        parent[rb] = ra;
        ++edges;
      }
    }
  }

  // Avoid a permutation when the whole matrix can be factored in place.
  if (edges === size - 1 && !needsPivot(read, size)) {
    const lower: Float64Array = factorBlock(read, size, repeats, band, work);
    return {
      repeats,
      solve: (right: Float64Array): Float64Array =>
        solveBlock(lower, repeats, size, right, band, work),
    };
  }

  // Group rows into connected components in strict ascending row order.
  const compMap: Map<number, number[]> = new Map();
  for (let row: number = 0; row < size; ++row) {
    const root: number = findGroup(parent, row);
    let list: number[] | undefined = compMap.get(root);
    if (list === undefined) {
      list = [];
      compMap.set(root, list);
    }
    list.push(row);
  }

  const blocks: IBlockFactor[] = [];
  for (const rows of compMap.values()) {
    const m: number = rows.length;
    if (m === 1) {
      const r: number = rows[0]!;
      const diag: number = read(r, r);
      if (diag > REPEATS * diag) {
        blocks.push({ kind: "scalar", row: r, root: Math.sqrt(diag) });
      } else {
        repeats[r] = 1;
      }
      continue;
    }
    // Keep declaration order within each group, including proportional rows of similar size.
    const floor: number = REPEATS * rows.reduce(
      (largest: number, row: number): number => Math.max(largest, read(row, row)),
      0,
    );
    const weak = (row: number): number => read(row, row) <= floor
      ? 1
      : 0;
    rows.sort((a: number, b: number): number => weak(a) - weak(b));
    // A weak row moving to the end can turn adjacent entries into
    // remote ones. Measure their distance in the actual pivot order.
    // The union-find array is free once the groups have been collected.
    for (let i: number = 0; i < m; ++i) parent[rows[i]!] = i;
    let width: number = 0;
    for (let i: number = 0; i < m; ++i) {
      const row: number = rows[i]!;
      for (let j: number = Math.max(0, row - band); j < row; ++j)
        if (read(row, j) !== 0)
          width = Math.max(width, Math.abs(i - parent[j]!));
    }
    const subRepeats: Uint8Array = new Uint8Array(m);
    const subLower: Float64Array = factorBlock(
      (i, j) => read(rows[i]!, rows[j]!),
      m,
      subRepeats,
      width,
      work,
    );
    for (let i: number = 0; i < m; ++i) repeats[rows[i]!] = subRepeats[i]!;
    blocks.push({
      kind: "block",
      band: width,
      rows: Int32Array.from(rows),
      lower: subLower,
      repeats: subRepeats,
    });
  }

  const solve = (right: Float64Array): Float64Array => {
    const answer: Float64Array = new Float64Array(size);
    for (let b: number = 0; b < blocks.length; ++b) {
      const block: IBlockFactor = blocks[b]!;
      if (block.kind === "scalar") {
        const y: number = right[block.row]! / block.root;
        answer[block.row] = y / block.root;
        continue;
      }
      const { rows, lower, repeats: subRepeats } = block;
      const m: number = rows.length;
      const subRight: Float64Array = new Float64Array(m);
      for (let i: number = 0; i < m; ++i) subRight[i] = right[rows[i]!]!;
      const subAnswer: Float64Array = solveBlock(
        lower,
        subRepeats,
        m,
        subRight,
        block.band,
        work,
      );
      for (let i: number = 0; i < m; ++i) answer[rows[i]!] = subAnswer[i]!;
    }
    return answer;
  };
  return { repeats, solve };
}

type IEntry = (row: number, column: number) => number;

/** Whether a negligible row precedes a significant one in a single block. */
function needsPivot(read: IEntry, size: number): boolean {
  let largest: number = 0;
  for (let row: number = 0; row < size; ++row)
    largest = Math.max(largest, read(row, row));
  let weak: boolean = false;
  for (let row: number = 0; row < size; ++row) {
    if (read(row, row) <= REPEATS * largest) weak = true;
    else if (weak) return true;
  }
  return false;
}

// Cholesky introduces no entries outside the lower band. Each row
// ends at its diagonal, so (row + 1) * band + column indexes an entry.
function factorBlock(
  read: IEntry,
  size: number,
  repeats: Uint8Array,
  band: number,
  work: IAutoMovieWorkObserver | undefined,
): Float64Array {
  const lower: Float64Array = new Float64Array(size * (band + 1));
  for (let row: number = 0; row < size; ++row) {
    const rowOff: number = (row + 1) * band;
    const first: number = Math.max(0, row - band);
    // The inner products in this row have lengths 0 through row - first.
    if (work) products(work, (row - first) * (row - first + 1) / 2);
    for (let column: number = first; column <= row; ++column) {
      const colOff: number = (column + 1) * band;
      let left: number = read(row, column);
      for (let inner: number = first; inner < column; ++inner)
        left -= lower[rowOff + inner]! * lower[colOff + inner]!;
      if (column < row) {
        if (repeats[column] === 0)
          lower[rowOff + column] = left / lower[colOff + column]!;
      } else if (left > REPEATS * read(row, row)) {
        lower[rowOff + row] = Math.sqrt(left);
      } else {
        repeats[row] = 1;
        lower.fill(0, rowOff + first, rowOff + row + 1);
      }
    }
  }
  return lower;
}

function solveBlock(
  lower: Float64Array,
  repeats: Uint8Array,
  size: number,
  right: Float64Array,
  band: number,
  work: IAutoMovieWorkObserver | undefined,
): Float64Array {
  const answer: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row) {
    if (repeats[row] === 1) continue;
    const rowOff: number = (row + 1) * band;
    if (work) products(work, Math.min(row, band));
    let left: number = right[row]!;
    for (let inner: number = Math.max(0, row - band); inner < row; ++inner)
      left -= lower[rowOff + inner]! * answer[inner]!;
    answer[row] = left / lower[rowOff + row]!;
  }
  for (let row: number = size - 1; row >= 0; --row) {
    if (repeats[row] === 1) continue;
    let left: number = answer[row]!;
    const end: number = Math.min(size, row + band + 1);
    if (work) products(work, end - row - 1);
    for (let inner: number = row + 1; inner < end; ++inner)
      left -= lower[(inner + 1) * band + row]! * answer[inner]!;
    answer[row] = left / lower[(row + 1) * band + row]!;
  }
  return answer;
}

/** Part of its first value below which a pivot belongs to a row that repeats others. */
const REPEATS: number = 1e-10;

type IBlockFactor =
  | {
      readonly kind: "scalar";
      readonly row: number;
      readonly root: number;
    }
  | {
      readonly kind: "block";
      readonly band: number;
      readonly rows: Int32Array;
      readonly lower: Float64Array;
      readonly repeats: Uint8Array;
    };

/** The factor of a symmetric matrix without negative directions. */
interface IRowFactor {
  /** Which rows repeat others. They get nothing. */
  readonly repeats: Uint8Array;

  /** Solve for one right side. */
  readonly solve: (right: Float64Array) => Float64Array;
}

/** Products of two stored entries in the factor or one of the triangular solves. */
function products(work: IAutoMovieWorkObserver | undefined, count: number): void {
  if (!work || count <= 0) return;
  work.debit("operations", count);
  work.debit("traversed", count * 2 * Float64Array.BYTES_PER_ELEMENT);
}
