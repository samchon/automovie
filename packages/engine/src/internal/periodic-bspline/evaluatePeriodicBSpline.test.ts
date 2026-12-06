import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluatePeriodicBSpline } from "./evaluatePeriodicBSpline";

describe("evaluatePeriodicBSpline", () => {
  // Four control points of a square: x then z.
  const square: number[] = [1, 0, -1, 0, 0, 1, 0, -1];

  it("reads (P_{i-1} + 4 P_i + P_{i+1}) / 6 at knot i", () => {
    const [x, z] = evaluatePeriodicBSpline(square, 4, 0);
    assert.ok(Math.abs(x - 4 / 6) <= 1e-15);
    assert.ok(Math.abs(z) <= 1e-15);
    const [x1, z1] = evaluatePeriodicBSpline(square, 4, Math.PI / 2);
    assert.ok(Math.abs(x1) <= 1e-15);
    assert.ok(Math.abs(z1 - 4 / 6) <= 1e-15);
  });

  it("repeats every turn and reads negative phases on the same curve", () => {
    for (const t of [0.3, 1.7, 4.1]) {
      const a = evaluatePeriodicBSpline(square, 4, t);
      const b = evaluatePeriodicBSpline(square, 4, t + 2 * Math.PI);
      const c = evaluatePeriodicBSpline(square, 4, t - 2 * Math.PI);
      for (let k: number = 0; k < 4; k++) {
        assert.ok(Math.abs(a[k]! - b[k]!) <= 1e-12);
        assert.ok(Math.abs(a[k]! - c[k]!) <= 1e-12);
      }
    }
  });

  it("returns phase derivatives that match central differences", () => {
    const h: number = 1e-6;
    for (const t of [0.2, 1.1, 3.3, 5.9]) {
      const [, , dx, dz] = evaluatePeriodicBSpline(square, 4, t);
      const after = evaluatePeriodicBSpline(square, 4, t + h);
      const before = evaluatePeriodicBSpline(square, 4, t - h);
      assert.ok(Math.abs((after[0] - before[0]) / (2 * h) - dx) <= 1e-7);
      assert.ok(Math.abs((after[1] - before[1]) / (2 * h) - dz) <= 1e-7);
    }
  });

  it("reproduces a constant from equal control points with no derivative", () => {
    // The weights sum to one only up to rounding, so the constant holds to an ulp.
    const value: number[] = [...evaluatePeriodicBSpline([3, 3, 3, -2, -2, -2], 3, 1)];
    [3, -2, 0, 0].forEach((expected: number, k: number): void => assert.ok(Math.abs(value[k]! - expected) <= 1e-15, value.join()));
  });
});
