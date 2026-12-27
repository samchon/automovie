import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { orderKktPattern } from "../quadratic-program/orderKktPattern";
import type { ISparseLdl } from "./ISparseLdl";

/**
 * Factor a sparse symmetric matrix without negative energy, by its diagonal and each pair once.
 *
 * A pivot that the rounding of its own row reaches is lifted to that rounding. The factor is then
 * the one of a matrix nearby, and the reader corrects its answers against the matrix itself.
 *
 * @returns The factors, or `undefined` where a row has nothing on its diagonal.
 * @reference Davis 2005, "Algorithm 849: a concise sparse Cholesky factorization package"
 * @reference [Clarabel.rs](https://github.com/oxfordcontrol/Clarabel.rs): a lifted pivot and
 *   its repair by refinement
 */
export function prepareSparseLdl(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
): ISparseLdl | undefined {
  const n: number = diagonal.length;
  const empty: Float64Array = new Float64Array(0);
  const order: Int32Array = orderKktPattern({
    n,
    m: 0,
    equalities: 0,
    p: diagonal,
    edges,
    q: new Float64Array(n),
    columns: new Int32Array(n + 1),
    rows: new Int32Array(0),
    values: empty,
    originalRows: new Int32Array(0),
    signs: empty,
    b: empty,
    d: new Float64Array(n).fill(1),
    e: empty,
    c: 1,
    normq: 0,
    normb: 0,
  });
  const place: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; ++i) place[order[i]!] = i;

  // The entries above the diagonal, by column of the ordered matrix.
  const upper: Int32Array = new Int32Array(n + 1);
  for (const { row, column } of edges)
    ++upper[Math.max(place[row]!, place[column]!) +
    1]!;
  for (let k: number = 0; k < n; ++k) upper[k + 1]! += upper[k]!;
  const cursor: Int32Array = upper.slice(0, n);
  const above: Int32Array = new Int32Array(edges.length);
  const entries: Float64Array = new Float64Array(edges.length);
  for (const { row, column, value } of edges) {
    const a: number = place[row]!;
    const b: number = place[column]!;
    const at: number = cursor[Math.max(a, b)]!++;
    above[at] = Math.min(a, b);
    entries[at] = value;
  }

  // The elimination tree, and how many entries each column of L has.
  const parent: Int32Array = new Int32Array(n).fill(-1);
  const marks: Int32Array = new Int32Array(n).fill(-1);
  const starts: Int32Array = new Int32Array(n + 1);
  for (let k: number = 0; k < n; ++k) {
    marks[k] = k;
    for (let p: number = upper[k]!; p < upper[k + 1]!; ++p)
      for (let row: number = above[p]!; marks[row] !== k; row = parent[row]!) {
        if (parent[row] === -1) parent[row] = k;
        ++starts[row + 1]!;
        marks[row] = k;
      }
  }
  for (let k: number = 0; k < n; ++k) starts[k + 1]! += starts[k]!;

  const rows: Int32Array = new Int32Array(starts[n]!);
  const values: Float64Array = new Float64Array(starts[n]!);
  const inverses: Float64Array = new Float64Array(n);
  const next: Int32Array = starts.slice(0, n);
  const work: Float64Array = new Float64Array(n);
  const pattern: Int32Array = new Int32Array(n);
  const path: Int32Array = new Int32Array(n);
  marks.fill(-1);
  for (let k: number = 0; k < n; ++k) {
    let top: number = n;
    marks[k] = k;
    for (let p: number = upper[k]!; p < upper[k + 1]!; ++p) {
      work[above[p]!]! += entries[p]!;
      let length: number = 0;
      for (let row: number = above[p]!; marks[row] !== k; row = parent[row]!) {
        path[length++] = row;
        marks[row] = k;
      }
      while (length !== 0) pattern[--top] = path[--length]!;
    }
    const own: number = diagonal[order[k]!]!;
    let pivot: number = own;
    for (let at: number = top; at < n; ++at) {
      const i: number = pattern[at]!;
      const y: number = work[i]!;
      work[i] = 0;
      const end: number = next[i]!;
      for (let p: number = starts[i]!; p < end; ++p)
        work[rows[p]!]! -= values[p]! * y;
      const share: number = y * inverses[i]!;
      pivot -= share * y;
      rows[end] = k;
      values[end] = share;
      next[i] = end + 1;
    }
    pivot = Math.max(pivot, 4 * Number.EPSILON * own);
    if (!(pivot > 0)) return undefined;
    inverses[k] = 1 / pivot;
  }
  return { order, starts, rows, values, inverses };
}
