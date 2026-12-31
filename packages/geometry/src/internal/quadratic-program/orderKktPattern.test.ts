import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { orderKktPattern } from "./orderKktPattern";

/** A program carrying only the sparsity read by the ordering. */
const pattern = (
  n: number,
  m: number,
  columns: number[],
  rows: number[],
  edges?: IQuadraticEdge[],
): IQuadraticData =>
  ({
    n,
    m,
    columns: Int32Array.from(columns),
    rows: Int32Array.from(rows),
    edges,
  }) as IQuadraticData;

describe("orderKktPattern", () => {
  test("degree-one slack columns avoid rescanning their shared row at both sizes", () => {
    const visits: number[] = [];
    for (const n of [16, 32]) {
      const graph = pattern(n, 1, Array.from({ length: n + 1 }, (_, i) => i), Array(n).fill(0));
      let scanned = 0;
      const order = orderKktPattern(graph, (count) => { scanned += count; });
      assert.deepEqual(Array.from(order), naiveMinimumDegree(graph));
      visits.push(scanned);
    }
    assert.deepEqual(visits, [0, 0]);
  });

  test("pendant columns preserve ordinal ties across a mixed sparse core", () => {
    for (const size of [4, 8, 16]) {
      const rows: number[] = [];
      const starts = [0];
      for (let i = 0; i < size; ++i) {
        rows.push(i, (i + 1) % size);
        starts.push(rows.length);
        rows.push(i);
        starts.push(rows.length);
      }
      const graph = pattern(2 * size, size, starts, rows, [{ row: 0, column: 2, value: 0.5 }]);
      assert.deepEqual(Array.from(orderKktPattern(graph)), naiveMinimumDegree(graph));
    }
  });

  test("eliminates by minimum live degree, then ordinal", () => {
    // Vertices 0, 1 are columns and 2, 3 rows: edges 0-2, 0-3, 1-3.
    // Degrees 2, 1, 1, 2 pick 1; then 3 drops to 1 beside 2, and 2 wins by ordinal;
    // 0 then has degree 1 and goes before 3.
    assert.deepEqual(Array.from(orderKktPattern(pattern(2, 2, [0, 2, 3], [0, 1, 1]))), [1, 2, 0, 3]);
  });

  test("counts a repeated row entry of one column once", () => {
    // Column 0 lists row 0 twice; with one edge 0-2 its degree ties row 2's at 1.
    assert.deepEqual(Array.from(orderKktPattern(pattern(2, 1, [0, 2, 2], [0, 0]))), [1, 0, 2]);
  });

  test("joins off-diagonal Hessian entries to the graph", () => {
    // Without the edge, isolated 1 would go first; with 0-1 both have degree 1.
    assert.deepEqual(
      Array.from(orderKktPattern(pattern(3, 0, [0, 0, 0, 0], [], [{ row: 0, column: 1, value: 5 }]))),
      [2, 0, 1],
    );
  });

  test("matches explicit minimum-degree tie-breaking on a 2-ring mesh graph", () => {
    const mesh: IQuadraticData = twoRingGrid(10, 10);
    const actual: Int32Array = orderKktPattern(mesh);
    const expected: number[] = naiveMinimumDegree(mesh);
    assert.deepEqual(Array.from(actual), expected);
  });

  test("matches explicit minimum-degree tie-breaking on a mixed KKT constraint and Hessian graph", () => {
    const n: number = 40;
    const m: number = 30;
    const colStarts: number[] = [0];
    const rowIndices: number[] = [];
    for (let c: number = 0; c < n; ++c) {
      rowIndices.push(c % m);
      rowIndices.push((c * 7 + 3) % m);
      if (c % 3 === 0) rowIndices.push((c * 5 + 11) % m);
      colStarts.push(rowIndices.length);
    }
    const edges: IQuadraticEdge[] = [];
    for (let u: number = 0; u < n; ++u) {
      if (u + 1 < n) edges.push({ row: u, column: u + 1, value: -1 });
      if (u + 5 < n) edges.push({ row: u, column: u + 5, value: 0.5 });
    }
    const mixed: IQuadraticData = pattern(n, m, colStarts, rowIndices, edges);
    assert.deepEqual(Array.from(orderKktPattern(mixed)), naiveMinimumDegree(mixed));
  });

  test("orders a 40x40 2-ring biharmonic mesh graph as a valid permutation", () => {
    const mesh: IQuadraticData = twoRingGrid(40, 40);
    const order: Int32Array = orderKktPattern(mesh);
    assert.equal(order.length, 1600);
    const seen: Uint8Array = new Uint8Array(1600);
    for (let i: number = 0; i < 1600; ++i) {
      const id: number = order[i]!;
      assert.ok(id >= 0 && id < 1600 && seen[id] === 0);
      seen[id] = 1;
    }
  });

  test("matches explicit minimum-degree tie-breaking on a 2-ring tubular cylinder", () => {
    const tube: IQuadraticData = twoRingTubes(1, 10, 12);
    assert.deepEqual(Array.from(orderKktPattern(tube)), naiveMinimumDegree(tube));
  });

  test("orders 20 disconnected 2-ring tubular cylinders (16000 vertices) deterministically", () => {
    const tubes: IQuadraticData = twoRingTubes(20, 20, 40);
    const order: Int32Array = orderKktPattern(tubes);
    assert.equal(order.length, 16000);
    const seen: Uint8Array = new Uint8Array(16000);
    for (let i: number = 0; i < 16000; ++i) {
      const id: number = order[i]!;
      assert.ok(id >= 0 && id < 16000 && seen[id] === 0);
      seen[id] = 1;
    }
  });
});

/** Build `components` disconnected 2-ring periodic tubular cylinders (`rings x around` each). */
function twoRingTubes(
  components: number,
  rings: number,
  around: number,
): IQuadraticData {
  const perComp: number = rings * around;
  const n: number = components * perComp;
  const edges: IQuadraticEdge[] = [];
  for (let comp: number = 0; comp < components; ++comp) {
    const base: number = comp * perComp;
    for (let r: number = 0; r < rings; ++r) {
      for (let c: number = 0; c < around; ++c) {
        const u: number = base + r * around + c;
        for (let dr: number = -2; dr <= 2; ++dr) {
          for (let dc: number = -2; dc <= 2; ++dc) {
            if (dr === 0 && dc === 0) continue;
            if (
              Math.abs(dr) + Math.abs(dc) > 2 &&
              (Math.abs(dr) > 1 || Math.abs(dc) > 1)
            )
              continue;
            const nr: number = r + dr;
            if (nr < 0 || nr >= rings) continue;
            const nc: number = (c + dc + around) % around;
            const v: number = base + nr * around + nc;
            if (u < v) edges.push({ row: u, column: v, value: -1 });
          }
        }
      }
    }
  }
  return pattern(n, 0, new Array<number>(n + 1).fill(0), [], edges);
}

/** Build a `rows x cols` 2-ring (distance <= 2) biharmonic Hessian graph. */
function twoRingGrid(rows: number, cols: number): IQuadraticData {
  const n: number = rows * cols;
  const edges: IQuadraticEdge[] = [];
  for (let r: number = 0; r < rows; ++r) {
    for (let c: number = 0; c < cols; ++c) {
      const u: number = r * cols + c;
      for (let dr: number = -2; dr <= 2; ++dr) {
        for (let dc: number = -2; dc <= 2; ++dc) {
          if (dr === 0 && dc === 0) continue;
          if (Math.abs(dr) + Math.abs(dc) > 2 && (Math.abs(dr) > 1 || Math.abs(dc) > 1))
            continue;
          const nr: number = r + dr;
          const nc: number = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const v: number = nr * cols + nc;
          if (u < v) edges.push({ row: u, column: v, value: -1 });
        }
      }
    }
  }
  return pattern(n, 0, new Array<number>(n + 1).fill(0), [], edges);
}

/** Reference explicit-clique minimum-degree ordering (degree, then ordinal). */
function naiveMinimumDegree(data: IQuadraticData): number[] {
  const size: number = data.n + data.m;
  const adj: Set<number>[] = Array.from({ length: size }, () => new Set<number>());
  for (let col: number = 0; col < data.n; ++col) {
    for (let at: number = data.columns[col]!; at < data.columns[col + 1]!; ++at) {
      const row: number = data.n + data.rows[at]!;
      adj[col]!.add(row);
      adj[row]!.add(col);
    }
  }
  for (const edge of data.edges ?? []) {
    adj[edge.row]!.add(edge.column);
    adj[edge.column]!.add(edge.row);
  }
  const alive: Uint8Array = new Uint8Array(size).fill(1);
  const order: number[] = [];
  for (let step: number = 0; step < size; ++step) {
    let best: number = -1;
    let bestDeg: number = Infinity;
    for (let v: number = 0; v < size; ++v) {
      if (alive[v] === 0) continue;
      const deg: number = adj[v]!.size;
      if (deg < bestDeg) {
        bestDeg = deg;
        best = v;
      }
    }
    alive[best] = 0;
    order.push(best);
    const nbrs: number[] = Array.from(adj[best]!);
    adj[best]!.clear();
    for (let i: number = 0; i < nbrs.length; ++i) {
      const u: number = nbrs[i]!;
      adj[u]!.delete(best);
      for (let j: number = 0; j < nbrs.length; ++j) {
        const w: number = nbrs[j]!;
        if (u !== w) adj[u]!.add(w);
      }
    }
  }
  return order;
}
