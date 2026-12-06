import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { periodicBSplineWeights } from "./periodicBSplineWeights";

describe("periodicBSplineWeights", () => {
  it("reads the uniform cubic B-spline knot weights 1/6, 4/6, 1/6 at the span start", () => {
    assert.deepEqual(periodicBSplineWeights(0), [1 / 6, 4 / 6, 1 / 6, 0]);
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
