import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareIncrementalLdl } from "./prepareIncrementalLdl";

function reconstructLdl(
  L: Float64Array,
  D: Float64Array,
  k: number,
): number[][] {
  const mat: number[][] = Array.from({ length: k }, () =>
    new Array<number>(k).fill(0),
  );
  const entry = (row: number, col: number): number =>
    col === row ? 1 : col < row ? L[((row * (row + 1)) >> 1) + col]! : 0;
  for (let i: number = 0; i < k; ++i) {
    for (let j: number = 0; j < k; ++j) {
      let s: number = 0;
      const limit: number = Math.min(i, j);
      for (let m: number = 0; m <= limit; ++m)
        s += entry(i, m) * D[m]! * entry(j, m);
      mat[i]![j] = s;
    }
  }
  return mat;
}

function gramMatrix(
  rows: readonly (readonly number[])[],
  rhos: readonly number[],
): number[][] {
  const k: number = rows.length;
  return Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => {
      let s: number = 0;
      for (let c: number = 0; c < rows[i]!.length; ++c)
        s += rows[i]![c]! * rows[j]![c]!;
      if (i === j) s += rhos[i]!;
      return s;
    }),
  );
}

describe("prepareIncrementalLdl", (): void => {
  test("matches full Gram matrix M_W M_W^T across add, middle-remove, front-remove and re-add sequences", (): void => {
    const allRows: readonly (readonly number[])[] = [
      [1.2, -0.4, 0.7, 0.2, -0.5],
      [-0.3, 1.5, 0.1, -0.8, 0.4],
      [0.5, 0.6, -1.1, 0.3, 0.9],
      [-0.9, 0.2, 0.4, 1.4, -0.1],
      [0.2, -0.7, -0.6, 0.5, 1.3],
    ];
    const factor = prepareIncrementalLdl({ maxDimension: 5, maxActive: 6 });
    const active: (readonly number[])[] = [];
    const rhos: number[] = [];

    const verify = (): void => {
      assert.equal(factor.activeCount, active.length);
      assert.equal(factor.singularIndex, -1);
      const got = reconstructLdl(factor.L, factor.D, active.length);
      const expected = gramMatrix(active, rhos);
      for (let i: number = 0; i < active.length; ++i)
        for (let j: number = 0; j < active.length; ++j)
          assert.ok(
            Math.abs(got[i]![j]! - expected[i]![j]!) <= 1e-12,
            `mismatch at (${i},${j}): got=${got[i]![j]} expected=${expected[i]![j]}`,
          );

      // Verify L D L^T solve accuracy.
      const rhs: number[] = active.map((_, i) => i * 0.7 - 1.1);
      const x = factor.solve(rhs);
      assert.notEqual(x, null);
      for (let i: number = 0; i < active.length; ++i) {
        let ax: number = 0;
        for (let j: number = 0; j < active.length; ++j)
          ax += expected[i]![j]! * x![j]!;
        assert.ok(Math.abs(ax - rhs[i]!) <= 1e-12);
      }
    };

    for (const row of allRows) {
      factor.addRow(row);
      active.push(row);
      rhos.push(0);
      verify();
    }

    // Remove middle row (index 2) — exercises Gill Algorithm C1.
    factor.removeRow(2);
    active.splice(2, 1);
    rhos.splice(2, 1);
    verify();

    // Remove first row (index 0).
    factor.removeRow(0);
    active.splice(0, 1);
    rhos.splice(0, 1);
    verify();

    // Remove last row (O(1) fast path).
    factor.removeRow(active.length - 1);
    active.pop();
    rhos.pop();
    verify();

    // Re-add removed rows cleanly.
    factor.addRow(allRows[2]!);
    active.push(allRows[2]!);
    rhos.push(0);
    factor.addRow(allRows[0]!);
    active.push(allRows[0]!);
    rhos.push(0);
    verify();
  });

  test("a solve after others gives the bits of a factor that has solved nothing before", (): void => {
    const rows: readonly (readonly number[])[] = [
      [1.2, -0.4, 0.7, 0.2, -0.5], [-0.3, 1.5, 0.1, -0.8, 0.4], [0.5, 0.6, -1.1, 0.3, 0.9], [-0.9, 0.2, 0.4, 1.4, -0.1],
    ];
    const used = prepareIncrementalLdl({ maxDimension: 5 });
    const steps: ((factor: typeof used) => void)[] = [];
    const change = (step: (factor: typeof used) => void, ...asked: readonly (readonly number[])[]): void => {
      steps.push(step);
      step(used);
      for (const rhs of asked) {
        const fresh = prepareIncrementalLdl({ maxDimension: 5 });
        for (const one of steps) one(fresh);
        assert.deepEqual(used.solve(rhs), fresh.solve(rhs));
      }
    };
    change((factor) => { factor.addRow(rows[0]!); factor.addRow(rows[1]!); factor.addRow(rows[2]!); }, [1, 2, 3], [1, 5, 3], [0, 5, 3], [-0, 5, 3]);
    change((factor) => factor.addRow(rows[3]!), [-0, 5, 3, 4]);
    change((factor) => factor.removeRow(1), [-0, 3, 4], [-0, 3, 7]);
    change((factor) => { factor.removeRow(2); factor.addRow(rows[1]!); }, [-0, 3, 7]);
    change((factor) => { factor.reset(); factor.addRow(rows[3]!); }, [-0]);
  });

  test("detects dependent rows via pivot refinement and returns exact singular direction", (): void => {
    const r0: readonly number[] = [1, 2, -1, 0.5];
    const r1: readonly number[] = [-0.5, 1, 3, -1];
    // Exact linear combination 2*r0 - 3*r1.
    const rDep: readonly number[] = r0.map((v, i) => 2 * v - 3 * r1[i]!);

    const factor = prepareIncrementalLdl({ maxDimension: 4, maxActive: 5 });
    for (const row of [r0, r1]) {
      factor.addRow(row);
      assert.equal(factor.singularIndex, -1);
    }
    factor.addRow(rDep);
    assert.equal(factor.singularIndex, 2);
    assert.equal(factor.solve([1, 1, 1]), null);

    const p = factor.singularDirection();
    assert.notEqual(p, null);
    assert.equal(p![2], 1);
    // Verify M_W^T p = 0.
    for (let c: number = 0; c < 4; ++c) {
      const residual: number =
        p![0]! * r0[c]! + p![1]! * r1[c]! + p![2]! * rDep[c]!;
      assert.ok(Math.abs(residual) <= 1e-12, `col ${c} residual=${residual}`);
    }

    // Removing the singular row restores nonsingularity.
    factor.removeRow(2);
    assert.equal(factor.singularIndex, -1);
    assert.notEqual(factor.solve([1, -1]), null);
  });

  test("supports soft-slack diagonal rho > 0 beyond primal dimension and reset reuse", (): void => {
    const factor = prepareIncrementalLdl({ maxDimension: 2, maxActive: 4 });
    const rows: readonly (readonly number[])[] = [
      [1, 0],
      [0, 1],
      [1, 1],
    ];
    const rhos: readonly number[] = [0.1, 0.2, 0.5];
    for (let i: number = 0; i < rows.length; ++i) {
      factor.addRow(rows[i]!, rhos[i]!);
      assert.equal(factor.singularIndex, -1);
    }
    const expected = gramMatrix(rows, rhos);
    const out: Float64Array = new Float64Array(3);
    const sol = factor.solve([1, 2, 3], out);
    assert.equal(sol, out);
    for (let i: number = 0; i < 3; ++i) {
      let ax: number = 0;
      for (let j: number = 0; j < 3; ++j) ax += expected[i]![j]! * out[j]!;
      assert.ok(Math.abs(ax - (i + 1)) <= 1e-12);
    }

    factor.reset();
    assert.equal(factor.activeCount, 0);
    assert.equal(factor.singularIndex, -1);
    factor.addRow([2, 0]);
    assert.equal(factor.D[0], 4);
  });

  test("rows that state their columns give the bits of whole rows, and no other column is read", (): void => {
    const size: number = 11;
    const spans = [[0, 0], [9, 10], [3, 6], [1, 9], [4, 4], [10, 10], [5, 8], [2, 3]] as const;
    let read: number = 0;
    const rowOf = (from: number, to: number, seed: number): number[] => new Proxy(
      Array.from({ length: size }, (_, j) => (j < from || j > to ? 0 : 1 / (1 + (3 * j + 5 * seed) % 7) - 0.3)),
      { get: (target, key) => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++read;
        return Reflect.get(target, key) as unknown;
      } });
    const [whole, stated] = [prepareIncrementalLdl({ maxDimension: size }), prepareIncrementalLdl({ maxDimension: size })];
    const same = (): void => {
      const count: number = whole.activeCount;
      assert.deepEqual(stated.L.subarray(0, count * (count + 1) / 2), whole.L.subarray(0, count * (count + 1) / 2));
      assert.deepEqual(stated.D.subarray(0, count), whole.D.subarray(0, count));
      const wanted: readonly number[] = Array.from({ length: count }, (_, i) => i - 1.5);
      assert.deepEqual(stated.solve(wanted), whole.solve(wanted));
    };
    const add = ([from, to]: readonly [number, number], seed: number): void => {
      whole.addRow(rowOf(from, to, seed));
      read = 0;
      stated.addRow(rowOf(from, to, seed), 0, from, to);
      // The columns are taken in groups of four.
      assert.ok(read <= to - from + 7, `${read} of ${from} to ${to}`);
      same();
    };
    spans.forEach(add);
    for (const place of [2, 0, 5]) {
      for (const factor of [whole, stated]) factor.removeRow(place);
      same();
    }
    spans.slice(0, 3).forEach((span, i) => add(span, i + 3));
  });

  test("a factor that starts again with shorter rows gives the bits of a new one", (): void => {
    const [used, fresh] = [prepareIncrementalLdl({ maxDimension: 6 }), prepareIncrementalLdl({ maxDimension: 3 })];
    for (const row of [[1, 2, 3, 4, 5, 6], [0, 1, 0, 2, 0, 3], [2, 0, 1, 0, 1, 1]]) used.addRow(row);
    used.removeRow(0);
    used.reset(3);
    for (const factor of [used, fresh]) for (const row of [[1, 2, 0], [0, 3, 1], [2, 0, 1]]) factor.addRow(row);
    assert.deepEqual(used.solve([1, 2, 3]), fresh.solve([1, 2, 3]));
    // A fourth row of three columns depends on the others.
    used.addRow([1, 1, 1]);
    assert.equal(used.singularIndex, 3);
    assert.throws((): void => used.reset(7), RangeError);
  });

  test("partitions one contiguous backing buffer across factor views without overlap and guards size overflow", (): void => {
    const n: number = 6;
    const maxActive: number = 8;
    const factor = prepareIncrementalLdl({ maxDimension: n, maxActive });
    const lLen: number = (maxActive * (maxActive + 1)) / 2;
    const expectedTotalBytes: number =
      (lLen + maxActive * n + 6 * maxActive + Math.max(maxActive, n)) *
      Float64Array.BYTES_PER_ELEMENT;
    // L and D share the exact same single backing ArrayBuffer with disjoint byte spans.
    assert.equal(factor.L.buffer, factor.D.buffer);
    assert.equal(factor.L.buffer.byteLength, expectedTotalBytes);
    assert.equal(factor.L.length, lLen);
    assert.equal(factor.D.length, maxActive);
    assert.equal(factor.L.byteOffset, 0);
    assert.equal(factor.D.byteOffset, lLen * Float64Array.BYTES_PER_ELEMENT);
    assert.throws(
      (): unknown => prepareIncrementalLdl({ maxDimension: 1, maxActive: 1e9 }),
      RangeError,
    );
  });
});

test("widening a reset factor cannot revive a column past a former span", () => {
  for (const width of [16, 32]) {
    const reused = prepareIncrementalLdl({ maxDimension: width });
    reused.addRow(new Float64Array(width).fill(1));
    reused.addRow(Float64Array.from({ length: width }, (_, j) => j));
    reused.removeRow(0);
    reused.reset(3);
    reused.addRow([0, 1, 0], 0, 1, 1);
    assert.deepEqual(reused.solve([-0]), Float64Array.of(-0));
    reused.reset(width);
    const full = prepareIncrementalLdl({ maxDimension: width });
    for (const k of [3, 4, width - 1]) {
      let reads = 0;
      const row = new Array<number>(width).fill(-0);
      row[k] = 1;
      full.addRow(row);
      reused.addRow(new Proxy(row, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }), 0, k, k);
      assert.equal(reads, 4);
    }
    assert.deepEqual(reused.solve([1, -0, 2]), full.solve([1, -0, 2]));
    assert.deepEqual(reused.D.slice(0, 3), Float64Array.of(1, 1, 1));
  }
});
