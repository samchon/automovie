import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readPchipFieldAt } from "./readPchipFieldAt";

describe("readPchipFieldAt", () => {
  // One component: y = x on [0, 1], then 10 + 5 (x - 1) on [1, 2].
  const x: number[] = [0, 1, 2];
  const coefficients: number[][][] = [[[0, 0, 1, 0]], [[0, 0, 5, 10]]];

  test("chooses the right interval at an interior knot", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1, 0), [10]);
  });

  test("reads the requested derivative order", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1.5, 1), [5]);
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1.5, 2), [0]);
  });

  test("extrapolates the closest polynomial beyond the support", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 3, 0), [20]);
    assert.deepEqual(readPchipFieldAt(x, coefficients, -1, 0), [-1]);
  });
});

test("the final interval takes at most one knot per bisection", () => {
  for (const power of [10, 11]) {
    const last = (1 << power) + 1;
    let reads = 0;
    const knots = new Proxy(Array.from({ length: last + 1 }, (_, i) => i), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const values = Array.from({ length: last }, (_, i) => [[0, 0, 1, i]]);
    assert.deepEqual(readPchipFieldAt(knots, values, last - 0.5, 0), [last - 0.5]);
    // One offset beyond the search.
    assert.ok(reads <= power + 1 + 1);
  }
});
