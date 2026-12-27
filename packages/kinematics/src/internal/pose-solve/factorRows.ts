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
 * @param matrix Rows of `size` numbers.
 */
export function factorRows(matrix: Float64Array, size: number): IRowFactor {
  const repeats: Uint8Array = new Uint8Array(size);
  if (size === 0)
    return { repeats, solve: (): Float64Array => new Float64Array(0) };

  // Find connected components over non-zero lower-triangle entries without reordering rows.
  const parent: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; ++i) parent[i] = i;
  const find = (x: number): number => {
    let root: number = x;
    while (parent[root] !== root) root = parent[root]!;
    let cur: number = x;
    while (parent[cur] !== root) {
      const next: number = parent[cur]!;
      parent[cur] = root;
      cur = next;
    }
    return root;
  };
  let edges: number = 0;
  for (let row: number = 1; row < size; ++row) {
    const rowOffset: number = size * row;
    for (let column: number = 0; column < row; ++column) {
      if (matrix[rowOffset + column] === 0) continue;
      const ra: number = find(row);
      const rb: number = find(column);
      if (ra !== rb) {
        parent[rb] = ra;
        ++edges;
      }
    }
  }

  // Avoid a permutation when the whole matrix can be factored in place.
  if (edges === size - 1 && !needsPivot(matrix, size)) {
    const lower: Float64Array = factorDenseBlock(matrix, size, repeats);
    return {
      repeats,
      solve: (right: Float64Array): Float64Array =>
        solveDenseBlock(lower, repeats, size, right),
    };
  }

  // Group rows into connected components in strict ascending row order.
  const compMap: Map<number, number[]> = new Map();
  for (let row: number = 0; row < size; ++row) {
    const root: number = find(row);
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
      const diag: number = matrix[size * r + r]!;
      if (diag > REPEATS * diag) {
        blocks.push({ kind: "scalar", row: r, root: Math.sqrt(diag) });
      } else {
        repeats[r] = 1;
      }
      continue;
    }
    // Keep declaration order within each group, including proportional rows of similar size.
    const floor: number = REPEATS * rows.reduce(
      (largest: number, row: number): number => Math.max(largest, matrix[size * row + row]!),
      0,
    );
    const weak = (row: number): number => matrix[size * row + row]! <= floor
      ? 1
      : 0;
    rows.sort((a: number, b: number): number => weak(a) - weak(b));
    const subMatrix: Float64Array = new Float64Array(m * m);
    for (let i: number = 0; i < m; ++i) {
      const ri: number = rows[i]!;
      const rowOffset: number = size * ri;
      for (let j: number = 0; j <= i; ++j) {
        const val: number = matrix[rowOffset + rows[j]!]!;
        subMatrix[m * i + j] = val;
        subMatrix[m * j + i] = val;
      }
    }
    const subRepeats: Uint8Array = new Uint8Array(m);
    const subLower: Float64Array = factorDenseBlock(subMatrix, m, subRepeats);
    for (let i: number = 0; i < m; ++i) repeats[rows[i]!] = subRepeats[i]!;
    blocks.push({
      kind: "dense",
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
      const subAnswer: Float64Array = solveDenseBlock(
        lower,
        subRepeats,
        m,
        subRight,
      );
      for (let i: number = 0; i < m; ++i) answer[rows[i]!] = subAnswer[i]!;
    }
    return answer;
  };
  return { repeats, solve };
}

/** Whether a negligible row precedes a significant one in a single block. */
function needsPivot(matrix: Float64Array, size: number): boolean {
  let largest: number = 0;
  for (let row: number = 0; row < size; ++row)
    largest = Math.max(largest, matrix[size * row + row]!);
  let weak: boolean = false;
  for (let row: number = 0; row < size; ++row) {
    if (matrix[size * row + row]! <= REPEATS * largest) weak = true;
    else if (weak) return true;
  }
  return false;
}

function factorDenseBlock(
  matrix: Float64Array,
  size: number,
  repeats: Uint8Array,
): Float64Array {
  const lower: Float64Array = new Float64Array(size * size);
  for (let row: number = 0; row < size; ++row) {
    const rowOff: number = size * row;
    for (let column: number = 0; column <= row; ++column) {
      const colOff: number = size * column;
      let left: number = matrix[rowOff + column]!;
      for (let inner: number = 0; inner < column; ++inner)
        left -= lower[rowOff + inner]! * lower[colOff + inner]!;
      if (column < row) {
        if (repeats[column] === 0)
          lower[rowOff + column] = left / lower[colOff + column]!;
      } else if (left > REPEATS * matrix[rowOff + row]!) {
        lower[rowOff + row] = Math.sqrt(left);
      } else {
        repeats[row] = 1;
        lower.fill(0, rowOff, rowOff + size);
      }
    }
  }
  return lower;
}

function solveDenseBlock(
  lower: Float64Array,
  repeats: Uint8Array,
  size: number,
  right: Float64Array,
): Float64Array {
  const answer: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row) {
    if (repeats[row] === 1) continue;
    const rowOff: number = size * row;
    let left: number = right[row]!;
    for (let inner: number = 0; inner < row; ++inner)
      left -= lower[rowOff + inner]! * answer[inner]!;
    answer[row] = left / lower[rowOff + row]!;
  }
  for (let row: number = size - 1; row >= 0; --row) {
    if (repeats[row] === 1) continue;
    let left: number = answer[row]!;
    for (let inner: number = row + 1; inner < size; ++inner)
      left -= lower[size * inner + row]! * answer[inner]!;
    answer[row] = left / lower[size * row + row]!;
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
      readonly kind: "dense";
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
