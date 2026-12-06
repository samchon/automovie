import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateHarmonicCurve } from "./evaluateHarmonicCurve";

const near = (actual: readonly number[], expected: readonly number[]): void =>
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) <= 1e-15, `${v} vs ${expected[i]}`),
  );

describe("evaluateHarmonicCurve", () => {
  // x = 1 + 2 cos t, z = 3 sin t: an ellipse centred at (1, 0).
  const ellipse: number[] = [1, 2, 0, 0, 0, 3];

  test("evaluates the ellipse and its phase derivative at t = 0", () => {
    assert.deepEqual(evaluateHarmonicCurve(ellipse, 1, 0), [3, 0, 0, 3]);
  });

  test("evaluates a quarter turn", () => {
    // (1 + 2 cos, 3 sin) and (-2 sin, 3 cos) at pi / 2.
    near(evaluateHarmonicCurve(ellipse, 1, Math.PI / 2), [1, 3, -2, 0]);
  });

  test("multiplies the second harmonic's derivative by its order", () => {
    // x = sin 2t has dx/dt = 2 cos 2t = 2 at t = 0.
    assert.deepEqual(
      evaluateHarmonicCurve([0, 0, 0, 0, 1, 0, 0, 0, 0, 0], 2, 0),
      [0, 0, 2, 0],
    );
  });

  test("returns the mean for order zero", () => {
    assert.deepEqual(evaluateHarmonicCurve([4, -5], 0, 1.3), [4, -5, 0, 0]);
  });
});
