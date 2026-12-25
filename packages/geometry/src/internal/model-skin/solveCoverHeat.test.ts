import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { solveCoverHeat } from "./solveCoverHeat";

/** Build a permuted screened path matrix `A = I + L` and exact loads `b_k = A * x_k`. */
function screenedPathSystem(
  n: number,
  m: number,
  seedShift: number = 0,
): {
  diagonal: Float64Array;
  edges: IQuadraticEdge[];
  loads: Float64Array[];
  expected: Float64Array[];
} {
  // Deterministic non-trivial permutation of 0..n-1.
  const perm: number[] = Array.from({ length: n }, (_, i) => (i * 7 + 3) % n);
  const diagonal: Float64Array = new Float64Array(n).fill(1);
  const edges: IQuadraticEdge[] = [];
  for (let i: number = 0; i + 1 < n; ++i) {
    const u: number = perm[i]!;
    const v: number = perm[i + 1]!;
    const w: number = 0.5 + 0.25 * (i % 3);
    diagonal[u]! += w;
    diagonal[v]! += w;
    edges.push({ row: u < v ? u : v, column: u < v ? v : u, value: -w });
  }
  const expected: Float64Array[] = [];
  const loads: Float64Array[] = [];
  for (let k: number = 0; k < m; ++k) {
    const x: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i)
      x[i] = ((i + 1) * (k + 1 + seedShift) % 13 - 6) / 8;
    const b: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) b[i] = diagonal[i]! * x[i]!;
    for (const { row, column, value } of edges) {
      b[row]! += value * x[column]!;
      b[column]! += value * x[row]!;
    }
    expected.push(x);
    loads.push(b);
  }
  return { diagonal, edges, loads, expected };
}

describe("solveCoverHeat", (): void => {
  test("two corners share heat by the closed form, however thin the triangle between them", (): void => {
    // (k + 1) x - k y = 1 and (k + 1) y - k x = 0 give x = (k + 1) / (2 k + 1) and y = k / (2 k + 1).
    for (const k of [0, 1, 1e3, 1e7]) {
      const [first, second] = solveCoverHeat(
        Float64Array.of(k + 1, k + 1),
        k ? [{ row: 0, column: 1, value: -k }] : [],
        [Float64Array.of(1, 0), Float64Array.of(0, 1)],
      );
      // The least eigenvalue is 1, so an answer errs by at most what its rows may miss, in both of them.
      const near: number = 2 * (1.1e-12 + 4 * Number.EPSILON * (2 * k + 2));
      const [x, y]: [number, number] = [(k + 1) / (2 * k + 1), k / (2 * k + 1)];
      for (const [value, expected] of [[first![0]!, x], [first![1]!, y], [second![0]!, y], [second![1]!, x]] as const)
        assert.ok(Math.abs(value - expected) <= near, `${value} instead of ${expected} at ${k}`);
    }
  });

  test("solves block-8 fast path and fallback across (n, m) thresholds with exact repeats and no input mutation", (): void => {
    for (const [n, m] of [[15, 8], [16, 3], [16, 4], [16, 8], [17, 9], [17, 17]] as const) {
      const { diagonal, edges, loads, expected } = screenedPathSystem(n, m);
      const diagSnap: Float64Array = diagonal.slice();
      const loadSnaps: Float64Array[] = loads.map((b) => b.slice());
      const out: Float64Array[] = solveCoverHeat(diagonal, edges, loads);
      assert.equal(out.length, m);
      // Inputs remain untouched and outputs are independent finite arrays.
      assert.deepEqual(diagonal, diagSnap);
      for (let k: number = 0; k < m; ++k) {
        assert.deepEqual(loads[k], loadSnaps[k]);
        assert.equal(out[k]!.length, n);
        for (let j: number = k + 1; j < m; ++j) assert.notEqual(out[k], out[j]);
        for (let i: number = 0; i < n; ++i) {
          assert.ok(Number.isFinite(out[k]![i]));
          assert.ok(
            Math.abs(out[k]![i]! - expected[k]![i]!) <= 1e-11,
            `(${n},${m}) col ${k} row ${i}: ${out[k]![i]} vs ${expected[k]![i]}`,
          );
        }
        // Per-row residual check.
        const res: Float64Array = new Float64Array(n);
        for (let i: number = 0; i < n; ++i) res[i] = diagonal[i]! * out[k]![i]! - loads[k]![i]!;
        for (const { row, column, value } of edges) {
          res[row]! += value * out[k]![column]!;
          res[column]! += value * out[k]![row]!;
        }
        for (let i: number = 0; i < n; ++i)
          assert.ok(Math.abs(res[i]!) <= 1e-11, `residual (${n},${m}) col ${k} row ${i}: ${res[i]}`);
      }
      // Exact bit-identical repeat.
      const repeat: Float64Array[] = solveCoverHeat(diagonal, edges, loads);
      assert.deepEqual(repeat, out);
    }

    // Identical corresponding block and tail lanes on the same factor (n = 17, 9 vs 17 loads).
    const sys17 = screenedPathSystem(17, 17);
    const out9 = solveCoverHeat(sys17.diagonal, sys17.edges, sys17.loads.slice(0, 9));
    const out17 = solveCoverHeat(sys17.diagonal, sys17.edges, sys17.loads);
    for (let k: number = 0; k < 9; ++k) assert.deepEqual(out9[k], out17[k]);
  });

  test("handles empty loads, tiny isolated pivot fallback, and singular inconsistent RHS", (): void => {
    const empty = screenedPathSystem(16, 0);
    assert.deepEqual(solveCoverHeat(empty.diagonal, empty.edges, []), []);

    // Tiny relative pivot (diag[1..15] = 1 <= 1e-14 * 1e15 = 10) triggers fallback cleanly
    // while keeping RHS norm O(1) so exact residual gate solves every row within 1e-9.
    const diag: Float64Array = new Float64Array(16).fill(1);
    diag[0] = 1e15;
    const rhsList: Float64Array[] = Array.from({ length: 4 }, (_, k) => {
      const b: Float64Array = new Float64Array(16).fill(k + 1);
      b[0] = 1;
      return b;
    });
    const fallbackOut: Float64Array[] = solveCoverHeat(diag, [], rhsList);
    for (let k: number = 0; k < 4; ++k) {
      assert.ok(Math.abs(fallbackOut[k]![0]! - 1e-15) <= 1e-9);
      assert.ok(Math.abs(fallbackOut[k]![15]! - (k + 1)) <= 1e-9);
    }

    // Singular system with inconsistent RHS must throw.
    const singularDiag: Float64Array = new Float64Array(16).fill(1);
    singularDiag[0] = 0;
    const badLoad: Float64Array = new Float64Array(16);
    badLoad[0] = 1;
    assert.throws(() => solveCoverHeat(singularDiag, [], [badLoad, badLoad, badLoad, badLoad]));
  });

  test("factors once across multi-RHS solves so 16 vs 8 loads adds at most 8*E edge.value reads", (): void => {
    const sys = screenedPathSystem(24, 16);
    const eCount: number = sys.edges.length;
    const countReads = (loadCount: number): { reads: number; out: Float64Array[] } => {
      let reads: number = 0;
      const trackedEdges: IQuadraticEdge[] = sys.edges.map(({ row, column, value }) => ({
        row,
        column,
        get value(): number {
          ++reads;
          return value;
        },
      }));
      const out: Float64Array[] = solveCoverHeat(
        sys.diagonal,
        trackedEdges,
        sys.loads.slice(0, loadCount),
      );
      return { reads, out };
    };
    const r8 = countReads(8);
    const r16 = countReads(16);
    for (let k: number = 0; k < 8; ++k) assert.deepEqual(r8.out[k], r16.out[k]);
    // Factor reads each edge once (fixed cost); each additional RHS adds 1 residual pass -> <= 8 * E extra reads.
    assert.ok(
      r16.reads - r8.reads <= 8 * eCount,
      `expected <= ${8 * eCount} extra edge reads for 8 extra RHS, got ${r16.reads - r8.reads}`,
    );
  });
});
