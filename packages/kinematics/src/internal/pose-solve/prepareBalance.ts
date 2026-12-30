import { factorRows } from "./factorRows";

/**
 * Prepare the matrix `N W^-1 N^T` of some rows `N` over the free unknowns with weights `W`.
 *
 * A private free column occurs just once, with coefficient -1. Its reciprocal
 * weight goes last on that diagonal and contributes nothing to the pose pull.
 *
 * Extracts per-row sparse non-zero column lists over free unknowns, splits genuinely independent
 * row/column connected components in ascending row order so floating-point sums are preserved
 * bit-for-bit. For m rows with half-bandwidth b after ordering, factor work is
 * O(m (b + 1)^2). Reading the original dense rows still costs O(count * width).
 */
export function prepareBalance(
  rows: readonly Float64Array[],
  weights: Float64Array,
  free: Uint8Array,
  diagonal?: Float64Array,
): IBalance {
  const count: number = rows.length;
  const width: number = weights.length;
  if (!count)
    return {
      groups: new Int32Array(0),
      repeats: new Uint8Array(0),
      load: () => new Float64Array(0),
      pull: () => new Float64Array(width),
    };
  const invWeights: Float64Array = new Float64Array(width);

  // Compact sparse representation of each row over free non-zero unknowns + union-find coupling.
  const sparseIndices: Int32Array[] = new Array(count);
  const sparseValues: Float64Array[] = new Array(count);
  const sparseScaled: Float64Array[] = new Array(count);
  const parent: Int32Array = new Int32Array(count);
  for (let row: number = 0; row < count; ++row) parent[row] = row;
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
  const colOwner: Int32Array = new Int32Array(width).fill(-1);

  for (let row: number = 0; row < count; ++row) {
    const dense: Float64Array = rows[row]!;
    let nnz: number = 0;
    for (let u: number = 0; u < width; ++u)
      if (free[u] === 1 && dense[u] !== 0) ++nnz;
    const indices: Int32Array = new Int32Array(nnz);
    const values: Float64Array = new Float64Array(nnz);
    const scaled: Float64Array = new Float64Array(nnz);
    let at: number = 0;
    for (let u: number = 0; u < width; ++u) {
      const val: number = dense[u]!;
      if (free[u] === 1 && val !== 0) {
        indices[at] = u;
        values[at] = val;
        const prev: number = colOwner[u]!;
        if (prev < 0) {
          colOwner[u] = row;
          invWeights[u] = 1 / weights[u]!;
        } else {
          const ra: number = find(prev);
          const rb: number = find(row);
          if (ra !== rb) parent[rb] = ra;
        }
        scaled[at] = val * invWeights[u]!;
        ++at;
      }
    }
    sparseIndices[row] = indices;
    sparseValues[row] = values;
    sparseScaled[row] = scaled;
  }

  // Group rows by connected component in strict ascending row order.
  const compMap: Map<number, number[]> = new Map();
  for (let row: number = 0; row < count; ++row) {
    const root: number = find(row);
    let list: number[] | undefined = compMap.get(root);
    if (list === undefined) {
      list = [];
      compMap.set(root, list);
    }
    list.push(row);
  }

  const groups: Int32Array = new Int32Array(count);
  for (const [root, own] of compMap) for (const row of own) groups[row] = root;
  const repeats: Uint8Array = new Uint8Array(count);
  let work: Float64Array | undefined;
  const blocks: IComponentBalance[] = [];

  for (const comp of compMap.values()) {
    const m: number = comp.length;
    if (m === 1) {
      const r: number = comp[0]!;
      const cVal: Float64Array = sparseValues[r]!;
      const rScaled: Float64Array = sparseScaled[r]!;
      let diag: number = 0;
      for (let k: number = 0; k < cVal.length; ++k)
        diag += cVal[k]! * rScaled[k]!;
      if (diagonal) diag += diagonal[r]!;
      if (diag > 0) {
        blocks.push({ kind: "scalar", row: r, root: Math.sqrt(diag) });
      } else {
        repeats[r] = 1;
      }
      continue;
    }
    // Only rows sharing a free column can have a nonzero product.
    // Each column belongs to one component. Reuse its owner slot for
    // the first local index, encoded negatively to distinguish the two.
    let band: number = 0;
    let shared = -1;
    for (let i: number = 0; i < m; ++i)
      for (const column of sparseIndices[comp[i]!]!) {
        const first: number = colOwner[column]!;
        if (first >= 0) colOwner[column] = -1 - i;
        else {
          band = Math.max(band, i + first + 1);
          if (shared === -1) shared = column;
          else if (shared !== column) shared = -2;
        }
      }
    const factor = () => {
      work ??= new Float64Array(width);
      const buffer = work;
      const blockMatrix: Float64Array = new Float64Array(m * (band + 1));
      for (let i: number = 0; i < m; ++i) {
        const row: number = comp[i]!;
        const rIdx: Int32Array = sparseIndices[row]!;
        const rScaled: Float64Array = sparseScaled[row]!;
        const rLen: number = rIdx.length;
        if (rLen === 0) continue;
        for (let k: number = 0; k < rLen; ++k) buffer[rIdx[k]!] = rScaled[k]!;
        for (let j: number = Math.max(0, i - band); j <= i; ++j) {
          const colRow: number = comp[j]!;
          const cIdx: Int32Array = sparseIndices[colRow]!;
          const cVal: Float64Array = sparseValues[colRow]!;
          let sum: number = 0;
          for (let k: number = 0; k < cIdx.length; ++k)
            sum += cVal[k]! * buffer[cIdx[k]!]!;
          if (i === j && diagonal) sum += diagonal[row]!;
          blockMatrix[(i + 1) * band + j] = sum;
        }
        for (let k: number = 0; k < rLen; ++k) buffer[rIdx[k]!] = 0;
      }
      return factorRows(blockMatrix, m, band);
    };
    // For one shared column, every other contribution is diagonal.
    // Use the smaller representation only when it saves storage.
    if (shared >= 0 && band + 1 > 4) {
      const solve = separateColumn(comp, shared, sparseIndices, sparseValues, sparseScaled, diagonal, factor);
      if (solve) {
        blocks.push({ kind: "block", rows: Int32Array.from(comp), solve });
        continue;
      }
    }
    const { repeats: blockRepeats, solve: blockSolve } = factor();
    for (let i: number = 0; i < m; ++i) repeats[comp[i]!] = blockRepeats[i]!;
    blocks.push({
      kind: "block",
      rows: Int32Array.from(comp),
      solve: blockSolve,
    });
  }

  const load = (right: Float64Array): Float64Array => {
    const loads: Float64Array = new Float64Array(count);
    for (let b: number = 0; b < blocks.length; ++b) {
      const block: IComponentBalance = blocks[b]!;
      if (block.kind === "scalar") {
        const y: number = right[block.row]! / block.root;
        loads[block.row] = y / block.root;
        continue;
      }
      const { rows: compRows, solve } = block;
      const m: number = compRows.length;
      const subRight: Float64Array = new Float64Array(m);
      for (let i: number = 0; i < m; ++i) subRight[i] = right[compRows[i]!]!;
      const subLoads: Float64Array = solve(subRight);
      for (let i: number = 0; i < m; ++i) loads[compRows[i]!] = subLoads[i]!;
    }
    return loads;
  };

  const pull = (loads: Float64Array): Float64Array => {
    const moved: Float64Array = new Float64Array(width);
    for (let index: number = 0; index < count; ++index) {
      const value: number = loads[index]!;
      if (value === 0) continue;
      const idx: Int32Array = sparseIndices[index]!;
      const sc: Float64Array = sparseScaled[index]!;
      for (let k: number = 0; k < idx.length; ++k) {
        const u: number = idx[k]!;
        moved[u] = moved[u]! + value * sc[k]!;
      }
    }
    return moved;
  };
  return { groups, repeats, load, pull };
}

/**
 * Solve (D + u vᵀ)x = b by eliminating the independent slides first.
 * Here u is the shared column and v includes its reciprocal weight.
 * A missing private direction or uncertain rank needs the ordinary factor.
 */
function separateColumn(
  rows: readonly number[],
  shared: number,
  indices: readonly Int32Array[],
  values: readonly Float64Array[],
  scaled: readonly Float64Array[],
  diagonal: Float64Array | undefined,
  factor: () => ReturnType<typeof factorRows>,
): ((right: Float64Array) => Float64Array) | null {
  const n = rows.length;
  const d = new Float64Array(n);
  const u = new Float64Array(n);
  const v = new Float64Array(n);
  let least = Infinity;
  let trace = 0;
  let divider = 1;
  for (let i = 0; i < n; ++i) {
    const row = rows[i]!;
    let own = 0;
    for (const [j, column] of indices[row]!.entries()) {
      const a = values[row]![j]!;
      const b = scaled[row]![j]!;
      if (column === shared) {
        u[i] = a;
        v[i] = b;
      } else own += a * b;
    }
    if (diagonal) own += diagonal[row]!;
    const common = u[i]! * v[i]!;
    if (!(own > 0 && common > 0)) return null;
    d[i] = own;
    least = Math.min(least, own);
    trace += own + common;
    divider += common / own;
  }
  // D bounds the smallest eigenvalue below, the trace the largest above.
  // Leave ample room above the repeat threshold for elimination error.
  if (!(least > Math.sqrt(Number.EPSILON) * trace && divider < Infinity)) return null;
  let full: ReturnType<typeof factorRows> | undefined;
  return (right) => {
    if (full) return full.solve(right);
    let total = 0;
    for (let i = 0; i < n; ++i) total += v[i]! * (right[i]! / d[i]!);
    const shift = total / divider;
    const result = new Float64Array(n);
    let actual = 0;
    for (let i = 0; i < n; ++i) {
      result[i] = (right[i]! - u[i]! * shift) / d[i]!;
      actual += v[i]! * result[i]!;
    }
    // Check the full coupled rows, including the response of every other
    // branch to the shared shift. Retry the original system on cancellation.
    for (let i = 0; i < n; ++i) {
      const own = d[i]! * result[i]!;
      const common = u[i]! * actual;
      const scale = Math.abs(right[i]!) + Math.abs(own) + Math.abs(common);
      if (!(scale < Infinity && Math.abs(own + common - right[i]!) <= (16 + 4 * n) * Number.EPSILON * scale)) {
        full = factor();
        return full.solve(right);
      }
    }
    return result;
  };
}

type IComponentBalance =
  | {
      readonly kind: "scalar";
      readonly row: number;
      readonly root: number;
    }
  | {
      readonly kind: "block";
      readonly rows: Int32Array;
      readonly solve: (right: Float64Array) => Float64Array;
    };

/** How some rows pull at the unknowns that are free. */
interface IBalance {
  /** One number for all rows that hang together by their unknowns. */
  readonly groups: Int32Array;

  /** Which rows repeat others. */
  readonly repeats: Uint8Array;

  /** Loads of the rows that change their values by `right` with the least weighted squares. */
  readonly load: (right: Float64Array) => Float64Array;

  /** The unknowns that some loads give, 0 for one that is not free. */
  readonly pull: (loads: Float64Array) => Float64Array;
}
