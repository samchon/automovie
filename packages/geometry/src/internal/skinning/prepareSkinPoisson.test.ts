import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSkinPoisson } from "./prepareSkinPoisson";

test("meets the closed solution of a localized load along a finely sampled strip", (): void => {
  const n: number = 512;
  const h: number = 1 / (n + 1);
  const rows: Int32Array = Int32Array.from(
    { length: n },
    (_: unknown, i: number): number => i,
  );
  const degree: Int32Array = new Int32Array(n).fill(2);
  degree[0] = degree[n - 1] = 1;
  const adjacent: Int32Array = new Int32Array(2 * n);
  adjacent[0] = 1;
  for (let i: number = 1; i < n; ++i) {
    adjacent[2 * i] = i - 1;
    if (i + 1 < n) adjacent[2 * i + 1] = i + 1;
  }
  const load: Float64Array = new Float64Array(3 * n);
  load[3 * (n / 2)] = 1;
  // The row (2 + h^2) x[i] - x[i - 1] - x[i + 1] has the solutions sinh(i p) with
  // 2 cosh p = 2 + h^2. Both ends are zero, and the load makes the kink.
  const p: number = 2 * Math.asinh(h / 2);
  const at: number = n / 2 + 1;
  const closed = (i: number): number =>
    (Math.sinh(Math.min(i, at) * p) * Math.sinh((n + 1 - Math.max(i, at)) * p)) /
    (Math.sinh(p) * Math.sinh((n + 1) * p));
  // Let the load lift the skin by 10 mm. It must stay right to the 0.25 mm that
  // a contact keeps two skins apart, and to a thousandth of that where the caller states it.
  const coarse: number = (closed(at) * 0.25) / 10;
  for (const bound of [coarse, coarse / 1000]) {
    const displacement: Float64Array = new Float64Array(3 * n);
    const solve: ReturnType<ReturnType<typeof prepareSkinPoisson>> =
      prepareSkinPoisson(
        rows,
        rows,
        degree,
        adjacent,
        new Float64Array(2 * n).fill(1),
        new Float64Array(n).fill(2 + h * h),
        new Float64Array(n).fill(h * h),
        bound,
      )();
    assert.equal(solve(load, displacement), 0);
    for (let i: number = 0; i < n; ++i) {
      const error: number = Math.abs(displacement[3 * i]! - closed(i + 1));
      assert.ok(error <= bound, `row ${i} is ${error} off, ${bound} allowed`);
      assert.equal(displacement[3 * i + 1], 0);
      assert.equal(displacement[3 * i + 2], 0);
    }
  }
});

test("the returned solution leaves a residual bounded by the original system and load", (): void => {
  const n: number = 64;
  const h: number = 1 / (n + 1);
  const rows: Int32Array = Int32Array.from({ length: n }, (_: unknown, i: number): number => i);
  const degree: Int32Array = new Int32Array(n).fill(2);
  degree[0] = degree[n - 1] = 1;
  const adjacent: Int32Array = new Int32Array(2 * n);
  adjacent[0] = 1;
  for (let i: number = 1; i < n; ++i) {
    adjacent[2 * i] = i - 1;
    if (i + 1 < n) adjacent[2 * i + 1] = i + 1;
  }
  const diagonal: Float64Array = new Float64Array(n).fill(2 + h * h);
  const screen: Float64Array = new Float64Array(n).fill(h * h);
  const weights: Float64Array = new Float64Array(2 * n).fill(1);
  const load: Float64Array = new Float64Array(3 * n);
  load[3 * (n / 2)] = 1;
  const solve = prepareSkinPoisson(rows, rows, degree, adjacent, weights, diagonal, screen, 1e-9)();
  const solution: Float64Array = new Float64Array(3 * n);
  assert.equal(solve(load, solution), 0);
  const residual: number[] = [];
  for (let i = 0; i < n; ++i) {
    let value: number = diagonal[i]! * solution[3 * i]! - load[3 * i]!;
    for (let k = 2 * i; k < 2 * i + degree[i]!; ++k)
      value -= weights[k]! * solution[3 * adjacent[k]!]!;
    residual.push(value);
    assert.equal(solution[3 * i + 1], 0);
    assert.equal(solution[3 * i + 2], 0);
  }
  const residualNorm: number = Math.hypot(...residual);
  const loadNorm: number = Math.hypot(...Array.from(load));
  assert.ok(residualNorm <= 1e-3 * loadNorm, `residual ${residualNorm} vs load ${loadNorm}`);
});

test("tells the load that is left over where the system has no definite answer", (): void => {
  // Two rows that pull at each other more than they hold themselves: the energy of a load along (1, 1) is below 0.
  const rows: Int32Array = Int32Array.of(0, 1);
  const solve: ReturnType<ReturnType<typeof prepareSkinPoisson>> =
    prepareSkinPoisson(rows, rows, Int32Array.of(1, 1), Int32Array.of(1, 0, 0, 0), Float64Array.of(2, 0, 2, 0), Float64Array.of(1, 1), Float64Array.of(1, 1), 1)();
  const solution: Float64Array = new Float64Array(6);
  const left: number = solve(Float64Array.of(1, 0, 0, 1, 0, 0), solution);
  assert.ok(left > 0 && left <= 1, `share ${left}`);
  assert.ok(solution.every(Number.isFinite));
});

test("tiny screened loads retain their displacement and original residual across solves", () => {
  const tiny = 1e-200;
  const solve = prepareSkinPoisson(Int32Array.of(0), Int32Array.of(0), Int32Array.of(0),
    new Int32Array(), new Float64Array(), Float64Array.of(tiny), Float64Array.of(tiny), 1e-9)();
  for (const amount of [1, 0, -2, 1]) {
    const rhs = Float64Array.of(amount * tiny, 0, 0);
    const out = new Float64Array(3);
    assert.equal(solve(rhs, out), 0);
    assert.ok(Math.abs(out[0]! - amount) <= 1e-9);
    assert.ok(Math.abs(tiny * out[0]! - rhs[0]!) / tiny <= 1e-9);
    assert.deepEqual([...out.slice(1)], [0, 0]);
  }
});
