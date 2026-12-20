import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { periodicBSplineWeights } from "./periodicBSplineWeights";

describe("periodicBSplineWeights", () => {
  it("reads the uniform cubic B-spline knot weights 1/6, 4/6, 1/6 at the span start", () => {
    assert.deepEqual(periodicBSplineWeights(0), [1 / 6, 4 / 6, 1 / 6, 0]);
  });

  it("reads the first two derivatives of the weights", () => {
    assert.deepEqual(periodicBSplineWeights(0, 1), [-1 / 2, 0, 1 / 2, 0]);
    assert.deepEqual(periodicBSplineWeights(0, 2), [1, -2, 1, 0]);
    // Uniform B-splines reproduce a line and a parabola: controls k and k^2
    // give slope 1 and second derivative 2 at any share.
    for (const f of [0.25, 0.5, 0.875]) {
      const line: number = periodicBSplineWeights(f, 1)
        .reduce((sum, w, k) => sum + w * (k - 1), 0);
      const parabola: number = periodicBSplineWeights(f, 2)
        .reduce((sum, w, k) => sum + w * (k - 1) ** 2, 0);
      assert.ok(Math.abs(line - 1) <= 1e-15);
      assert.ok(Math.abs(parabola - 2) <= 1e-15);
    }
  });

  it("is symmetric at the middle and sums to one everywhere", () => {
    assert.deepEqual(periodicBSplineWeights(0.5), [1 / 48, 23 / 48, 23 / 48, 1 / 48]);
    for (const f of [0, 0.1, 0.37, 0.5, 0.9, 1]) {
      const w: number[] = periodicBSplineWeights(f);
      assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 1) <= 1e-15);
      assert.ok(w.every((v) => v >= 0));
    }
  });
});
