import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fitMotionTrajectoryPolynomial } from "./fitMotionTrajectoryPolynomial";

describe("fitMotionTrajectoryPolynomial", () => {
  test("recovers two quintic coefficients from an independent expanded derivative", (): void => {
    // The derivative of u + u²(1-u)²(4-2u).
    const derivative = (u: number): number =>
      1 + 8 * u - 30 * u ** 2 + 32 * u ** 3 - 10 * u ** 4;
    const coefficients: number[] = fitMotionTrajectoryPolynomial(
      1,
      0,
      0,
      derivative(0.86),
      derivative(0.93),
    );

    assert.deepEqual(coefficients.slice(0, 3), [1, 0, 0]);
    assert.ok(Math.abs(coefficients[3]! - 4) < 1e-10);
    assert.ok(Math.abs(coefficients[4]! + 2) < 1e-10);
  });
});
