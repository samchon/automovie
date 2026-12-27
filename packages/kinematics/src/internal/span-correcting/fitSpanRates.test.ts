import assert from "node:assert/strict";
import { test } from "vitest";

import { fitSpanRates } from "./fitSpanRates";

test("five fixed poses keep their end rates and match the dense inverse with no higher peak", (): void => {
  const values = [4, 10, 11, 5, 3];
  const initial = [2, 0, 0, 0, -3];
  const rates = fitSpanRates([0, 1, 2, 3, 4], values, initial[0]!, initial[4]!);
  assert.equal(rates[0], 2);
  assert.equal(rates[4], -3);
  // Unit spacing gives diagonal 4 with neighbours 1. The right hand side
  // is three times each outer difference, less any known rate.
  const inverse = [[15, -4, 1], [-4, 16, -4], [1, -4, 15]];
  inverse.forEach(([x, y, z], i) => {
    const expected = (19 * x! - 15 * y! - 21 * z!) / 56;
    assert.ok(Math.abs(rates[i + 1]! - expected) < 1e-13);
  });
  const peak = (v: ArrayLike<number>): number => {
    let most = 0;
    for (let i = 0; i < 4; ++i) {
      const six = 6 * (values[i + 1]! - values[i]!);
      most = Math.max(most, Math.abs(six - 4 * v[i]! - 2 * v[i + 1]!),
        Math.abs(2 * v[i]! + 4 * v[i + 1]! - six));
    }
    return most;
  };
  assert.ok(peak(rates) < peak(initial));
});

test("uneven knots reproduce the rates of a cubic and a split keeps both sides", (): void => {
  const times = [0, 0.25, 1, 2.5, 4];
  const values = times.map((t) => 2 * t * t * t - 5 * t * t + 4 * t + 7);
  const rates = fitSpanRates(times, values, 4, 60);
  times.forEach((t, i) =>
    assert.ok(Math.abs(rates[i]! - (6 * t * t - 10 * t + 4)) < 1e-12));
  assert.deepEqual(fitSpanRates([4, 5], [71, 71], -30, 0), Float64Array.of(-30, 0));
});

test("doubling the knots doubles value reads apart from the end and a single piece needs none", (): void => {
  for (const n of [2, 32, 64]) {
    let reads = 0;
    const values = Array.from({ length: n }, (_, i) => i);
    const counted = new Proxy(values, {
      get(target, key, receiver) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const rates = fitSpanRates(values, counted, 1, 1);
    assert.ok(rates.every((v) => Math.abs(v - 1) < 1e-13));
    assert.equal(reads, n === 2 ? 0 : 2 * (n - 1));
  }
});
