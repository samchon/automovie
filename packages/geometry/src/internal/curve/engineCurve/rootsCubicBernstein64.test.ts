import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { rootsCubicBernstein64 } from "./rootsCubicBernstein64";

describe("rootsCubicBernstein64", () => {
  test("finds the root of a degree-elevated line", () => {
    // f(t) = 2t - 1 has Bernstein coefficients f(i / 3).
    const roots = rootsCubicBernstein64([-1, -1 / 3, 1 / 3, 1]);
    assert.equal(roots.length, 1);
    assert.ok(Math.abs(roots[0]! - 0.5) < 1e-15);
  });

  test("finds the three roots of (t - 1/4)(t - 1/2)(t - 3/4)", () => {
    // Its power form t^3 - 1.5 t^2 + 0.6875 t - 0.09375 has Bernstein
    // coefficients d, d + c/3, d + 2c/3 + b/3, a + b + c + d.
    const [a, b, c, d] = [1, -1.5, 0.6875, -0.09375];
    const roots = rootsCubicBernstein64([d, d + c / 3, d + (2 * c) / 3 + b / 3, a + b + c + d]);
    assert.equal(roots.length, 3);
    [0.25, 0.5, 0.75].forEach((r, i) => assert.ok(Math.abs(roots[i]! - r) < 1e-12));
  });

  test("finds the same roots at any size of the coefficients and tells close ones apart", () => {
    const q: number[] = [-0.09375, 0.13541666666666666, -0.13541666666666666, 0.09375];
    for (const scale of [2 ** -400, 2 ** -40, 2 ** 40, 2 ** 400])
      assert.deepEqual(rootsCubicBernstein64(q.map((v) => v * scale)), rootsCubicBernstein64(q));
    // (t - 2^-20)(t - 2^-19), two roots a millionth apart.
    const [r, s] = [2 ** -20, 2 ** -19];
    const roots = rootsCubicBernstein64([r * s, r * s - (r + s) / 3, r * s - (2 * (r + s)) / 3 + 1 / 3, r * s - (r + s) + 1]);
    assert.ok(roots.length === 2 && roots.every((t) => Math.abs((t - r) * (t - s)) < 1e-14));
    // A double root is one root.
    assert.equal(rootsCubicBernstein64([0.25, -1 / 12, -1 / 12, 0.25]).length, 1);
  });

  test("reports end roots and nothing for a zero or rootless cubic", () => {
    assert.deepEqual(rootsCubicBernstein64([0, 1, 1, 1]), [0]);
    assert.deepEqual(rootsCubicBernstein64([1, 1, 1, 0]), [1]);
    assert.deepEqual(rootsCubicBernstein64([1, 1, 1, 1]), []);
    assert.deepEqual(rootsCubicBernstein64([0, 0, 0, 0]), []);
  });

  test("decides a value just below and just above fifteen roundings of the largest coefficient, at any size and sign", () => {
    // The three levels of the evaluation round five times each, by half a unit in the last place.
    const unit: number = 2 ** -53;
    for (const scale of [1, 2 ** 1021, 2 ** -1000])
      for (const sign of [1, -1]) {
        const solve = (q: readonly number[]): number[] => rootsCubicBernstein64(q.map((value) => sign * scale * value));
        // An end value of 14 or 16 roundings of one. The rest of the cubic stays near one.
        const end = (value: number): number[] => [value * unit, 1, 1, 1];
        for (const value of [14, -14]) {
          assert.deepEqual(solve(end(value)), [0]);
          assert.deepEqual(solve(end(value).reverse()), [1]);
        }
        assert.deepEqual(solve(end(16)), []);
        assert.deepEqual(solve(end(16).reverse()), []);
        const [first, ...others] = solve(end(-16));
        assert.ok(others.length === 0 && first! >= 0 && first! < 1e-14, `${first}`);
        const [last, ...rest] = solve(end(-16).reverse());
        assert.ok(rest.length === 0 && last! <= 1 && last! > 1 - 1e-14, `${last}`);

        // 12 (t - 1/2)^2 + d has its least value d at 1/2, and fifteen roundings of its end value 3 are 45 units.
        const dip = (d: number): number[] => [3 + d * unit, -1 + d * unit, -1 + d * unit, 3 + d * unit];
        for (const d of [40, -40]) {
          const roots: number[] = solve(dip(d));
          assert.ok(roots.length === 1 && Math.abs(roots[0]! - 0.5) <= 2 ** -50, `${roots}`);
        }
        assert.deepEqual(solve(dip(52)), []);
        const pair: number[] = solve(dip(-52));
        assert.ok(pair.length === 2 && pair[0]! < 0.5 && pair[1]! > 0.5, `${pair}`);
        assert.ok(pair.every((t) => Math.abs(t - 0.5) < 1e-7), `${pair}`);

        // x^3 - 3 k x for x = 2 t - 1 is zero at x = 0 and x^2 = 3 k. Between them it reaches 2 k^(3/2).
        const wave = (k: number): number[] => [-1 + 3 * k, 1 + k, -1 - k, 1 - 3 * k];
        // Eight units cannot part the three roots, which lie within 2^-17 of the middle.
        const merged: number[] = solve(wave(2 ** -34));
        assert.ok(merged.length === 1 && Math.abs(merged[0]! - 0.5) <= 2 ** -17, `${merged}`);
        // Sixty-four units part them.
        const parted: number[] = solve(wave(2 ** -32));
        const offset: number = Math.sqrt(3) * 2 ** -17;
        assert.equal(parted.length, 3);
        [-offset, 0, offset].forEach((at, i) => assert.ok(Math.abs(parted[i]! - 0.5 - at) < 2 ** -18, `${parted}`));
      }
  });
});
