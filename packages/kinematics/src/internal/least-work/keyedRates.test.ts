import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { keyedRates } from "./keyedRates";

describe("keyedRates tridiagonal and active-set solver", (): void => {
  test.each([8, 16])("isolated rates between %i repeated stops need no elimination buffers", (count): void => {
    const seconds = Array.from({ length: 2 * count + 1 }, (_, i) => i);
    const stated = seconds.map((i) => i % 2 ? null : 0);
    const original = globalThis.Float64Array;
    const sizes: number[] = [];
    const read = (values: number[]): number[] => {
      sizes.length = 0;
      try {
        globalThis.Float64Array = new Proxy(original, {
          construct(target, args) {
            const row = Reflect.construct(target, args) as Float64Array;
            sizes.push(row.length);
            return row;
          },
        });
        return keyedRates(seconds, values, stated);
      } finally {
        globalThis.Float64Array = original;
      }
    };
    // A unit displacement on both sides between stops gives 4v = 6.
    for (const direction of [1, -1]) {
      const rates = read(seconds.map((i) => direction * i));
      assert.deepEqual(rates, seconds.map((i) => i % 2 ? direction * 1.5 : 0));
      assert.ok(sizes.filter((size) => size === seconds.length).length <= 2);
    }
    // The last pair of slopes 1 and 10 forces the upper bound of 3.
    const steep = [...seconds];
    steep[2 * count]! += 9;
    const bounded = read(steep);
    assert.deepEqual(bounded, seconds.map((i) => i === 2 * count - 1 ? 3 : i % 2 ? 1.5 : 0));
    assert.equal(sizes.filter((size) => size === seconds.length).length, 4);
  });

  test("satisfies KKT optimality on unconstrained, clamped and turning keys without Gauss-Seidel sweeps", (): void => {
    const checkKkt = (
      seconds: readonly number[],
      values: readonly number[],
      stated: readonly (number | null)[],
      rates: readonly number[],
    ): void => {
      assert.equal(rates.length, seconds.length);
      for (let k = 0; k < seconds.length; ++k) {
        if (stated[k] !== null) {
          assert.equal(rates[k], stated[k]);
          continue;
        }
        const h0 = seconds[k]! - seconds[k - 1]!;
        const h1 = seconds[k + 1]! - seconds[k]!;
        const s0 = (values[k]! - values[k - 1]!) / h0;
        const s1 = (values[k + 1]! - values[k]!) / h1;
        if (s0 * s1 <= 0) {
          assert.equal(rates[k], 0);
          continue;
        }
        const sign = Math.sign(s0);
        const cap = 3 * Math.min(Math.abs(s0), Math.abs(s1));
        const lo = sign > 0 ? 0 : -cap;
        const hi = sign > 0 ? cap : 0;
        const r = rates[k]!;
        assert.ok(r >= lo - 1e-11 && r <= hi + 1e-11, `key ${k}: ${r} outside [${lo}, ${hi}]`);
        const grad =
          rates[k - 1]! / h0 +
          2 * (1 / h0 + 1 / h1) * r +
          rates[k + 1]! / h1 -
          3 * (s0 / h0 + s1 / h1);
        const scale = Math.max(1, Math.abs(3 * (s0 / h0 + s1 / h1)));
        if (r > lo + 1e-11 && r < hi - 1e-11)
          assert.ok(Math.abs(grad) <= 1e-8 * scale, `interior key ${k} grad=${grad}`);
        else if (r <= lo + 1e-11)
          assert.ok(grad >= -1e-8 * scale, `lower-clamped key ${k} grad=${grad}`);
        else
          assert.ok(grad <= 1e-8 * scale, `upper-clamped key ${k} grad=${grad}`);
      }
    };

    // Unconstrained monotone 32-key sequence: Gauss-Seidel takes > 20 sweeps (> 600 Math.abs calls).
    const n = 32;
    const seconds = Array.from({ length: n }, (_, i) => i * 0.25);
    const values = seconds.map((t) => t + 0.1 * t * t);
    const stated: (number | null)[] = seconds.map((_, i) => (i === 0 ? 0.5 : i === n - 1 ? 2 : null));
    const { value: rates, calls } = watchHost(Math, "abs", () => keyedRates(seconds, values, stated));
    checkKkt(seconds, values, stated, rates);
    // Exact tridiagonal solve needs O(n) ops (<= 4 * n Math.abs calls), vs > 20 * n for Gauss-Seidel.
    assert.ok(calls.length <= 5 * n, `expected <= ${5 * n} Math.abs calls, got ${calls.length}`);

    // Steep step forcing box clamping and sign reversals.
    const stepSec = [0, 1, 1.05, 2, 3, 3.1, 4, 5];
    const stepVal = [0, 0.01, 2.0, 2.02, 2.05, 0.5, 0.4, 0.1];
    const stepStated: (number | null)[] = [0, null, null, null, null, null, null, 0];
    const clamped = keyedRates(stepSec, stepVal, stepStated);
    checkKkt(stepSec, stepVal, stepStated, clamped);
  });

  test.each([16, 32])("bypasses slope and tridiagonal setup when all %i keys state explicit rates (#8557)", (n): void => {
    const seconds = Array.from({ length: n }, (_, i) => i * 0.25);
    const rawValues = seconds.map((t) => t * t);
    const stated = seconds.map((t) => 2 * t);
    let valueReads = 0;
    const observedValues = new Proxy(rawValues, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++valueReads;
        return Reflect.get(target, prop, target);
      },
    });
    const out = keyedRates(seconds, observedValues, stated);
    assert.deepEqual(out, stated);
    assert.equal(valueReads, 0, `expected 0 value reads when all ${n} rates are stated, got ${valueReads}`);

    // Positive control: leaving one interior rate null reads values and solves the tridiagonal system.
    const openStated: (number | null)[] = stated.map((r, i) => (i === n / 2 ? null : r));
    valueReads = 0;
    const solved = keyedRates(seconds, observedValues, openStated);
    assert.ok(valueReads >= 2 * (n - 1), `expected value reads on open interior key, got ${valueReads}`);
    assert.equal(solved.length, n);
  });
});
