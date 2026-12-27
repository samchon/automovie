import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHeldRates } from "./fitHeldRates";

test("a moving contact keeps its rate through a five-knot fit, including dependent rows", () => {
  const seconds = [0, 1, 2, 3, 4];
  const values = seconds.map((t) => Float64Array.of(10 * t, -8 * t));
  const rates = seconds.map(() => Float64Array.of(1, 1));
  const held = [Float64Array.of(1, 1), Float64Array.of(-2, -2)];
  const pinned = [...held, Float64Array.of(1, 0)];
  for (const middle of [held, pinned]) {
    const fitted = fitHeldRates(seconds, values, rates, [[], held, middle, held, []]);
    assert.ok(fitted);
    assert.equal(fitted[0], rates[0]);
    assert.equal(fitted[4], rates[4]);
    // Remove the common drift of one. The two remaining tracks are opposites.
    // With the middle free, symmetry gives 4a + b = 54, 2a + 4b = 54.
    const wanted = middle === held ? [81 / 7, 54 / 7, 81 / 7] : [13.5, 0, 13.5];
    for (const [i, speed] of wanted.entries()) {
      const [a, b] = fitted[i + 1]!;
      assert.ok(Math.abs(a! - 1 - speed) < 1e-12);
      assert.ok(Math.abs(a! + b! - 2) < 1e-12);
    }
    assert.ok(rates.every((pair) => pair[0] === 1 && pair[1] === 1));
  }
});

test("two almost parallel contact directions still hold both rates at every scale", () => {
  const seconds = [0, 1, 2];
  const values = seconds.map((t) => Float64Array.of(0, t, t));
  const rates = seconds.map(() => new Float64Array(3));
  for (const scale of [1, 1e-180, 1e180]) {
    const held = [Float64Array.of(scale, 0, 0), Float64Array.of(scale, scale * 1e-10, 0)];
    for (const rows of [held, [...held].reverse()]) {
      const fitted = fitHeldRates(seconds, values, rates, [[], rows, []]);
      assert.ok(fitted);
      assert.deepEqual(Array.from(fitted[1]!), [0, 0, 1.5]);
    }
  }
});

test("the contact at each interior second is read once to factor and once to check", () => {
  for (const length of [2, 32, 64]) {
    const seconds = Array.from({ length }, (_, i) => i / 2);
    const values = seconds.map((t) => Float64Array.of(3 * t, -3 * t));
    const rates = seconds.map(() => Float64Array.of(3, -3));
    let visits = 0;
    const rows = new Proxy(seconds.map(() => [Float64Array.of(1, 1)]), {
      get(target, key, receiver) {
        if (key !== "length") ++visits;
        return Reflect.get(target, key, receiver);
      },
    });
    const result = fitHeldRates(seconds, values, rates, rows);
    assert.deepEqual(result, rates);
    assert.equal(visits, 2 * (length - 2));
  }
});
