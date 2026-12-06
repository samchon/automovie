import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryPolynomialSlope } from "./prepareMotionTrajectoryPolynomialSlope";
import { prepareMotionTrajectoryPolynomialValue } from "./prepareMotionTrajectoryPolynomialValue";

describe("prepareMotionTrajectoryPolynomialSlope", (): void => {
  test("starts at a + b and ends at a - b - c of the quartic", (): void => {
    // d/du [u a + u w b + u^2 w c + u^2 w^2 d] = a + b at 0 and a - b - c at 1.
    const slope = prepareMotionTrajectoryPolynomialSlope(2, 3, 5, 7);
    assert.equal(slope(0), 5);
    assert.equal(slope(1), -6);
  });

  test("differentiates the value reader, quartic and quintic", (): void => {
    for (const e of [undefined, 11]) {
      const value = prepareMotionTrajectoryPolynomialValue(2, -3, 5, 7, e);
      const slope = prepareMotionTrajectoryPolynomialSlope(2, -3, 5, 7, e);
      for (const u of [0.1, 0.4, 0.8]) {
        const step: number = 1e-6;
        const difference: number = (value(u + step) - value(u - step)) / (2 * step);
        assert.ok(Math.abs(difference - slope(u)) <= 1e-8);
      }
    }
  });
});
