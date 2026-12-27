import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readPchipSplineAt } from "./readPchipSplineAt";

describe("readPchipSplineAt", () => {
  // y = x on [0, 1], then 10 + 5 (x - 1) on [1, 2].
  const xs: number[] = [0, 1, 2];
  const coefficients: number[][] = [
    [0, 0, 1, 0],
    [0, 0, 5, 10],
  ];

  test("evaluates the interval holding the coordinate", () => {
    assert.equal(readPchipSplineAt(xs, coefficients, 0.5, false), 0.5);
    assert.equal(readPchipSplineAt(xs, coefficients, 1.5, false), 12.5);
    assert.equal(readPchipSplineAt(xs, coefficients, 1.5, true), 5);
  });

  test("chooses the right interval at an interior knot", () => {
    assert.equal(readPchipSplineAt(xs, coefficients, 1, false), 10);
  });

  test("refuses coordinates outside the closed range", () => {
    for (const x of [-1e-9, 2 + 1e-9])
      assert.throws(() => readPchipSplineAt(xs, coefficients, x, false), /^Error: Outside scalar spline coordinate range$/);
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
    const values = Array.from({ length: last }, (_, i) => [0, 0, 1, i]);
    assert.equal(readPchipSplineAt(knots, values, last - 0.5, false), last - 0.5);
    // One offset and the two end checks beyond the search.
    assert.ok(reads <= power + 1 + 3);
  }
});
