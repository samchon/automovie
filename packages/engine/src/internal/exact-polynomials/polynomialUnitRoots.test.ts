import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { polynomialUnitRoots } from "./polynomialUnitRoots";

const near = (actual: readonly number[], expected: readonly number[]): void => {
  assert.equal(actual.length, expected.length, `${actual}`);
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) <= 1e-15, `${v} vs ${expected[i]}`),
  );
};

describe("polynomialUnitRoots", () => {
  test("finds two simple roots", () => {
    // (x - 1/4)(x - 3/4) = x^2 - x + 3/16.
    near(polynomialUnitRoots([3 / 16, -1, 1]), [0.25, 0.75]);
  });

  test("reports roots at both ends of the interval", () => {
    // x(x - 1/2) and x - 1.
    near(polynomialUnitRoots([0, -0.5, 1]), [0, 0.5]);
    near(polynomialUnitRoots([-1, 1]), [1]);
  });

  test("reports a double root once", () => {
    // (x - 1/2)^2 only touches zero, so no sign changes around it.
    near(polynomialUnitRoots([0.25, -1, 1]), [0.5]);
  });

  test("returns no root for a constant or a root outside [0, 1]", () => {
    assert.deepEqual(polynomialUnitRoots([3]), []);
    assert.deepEqual(polynomialUnitRoots([0, 0]), []);
    assert.deepEqual(polynomialUnitRoots([2, -1]), []);
  });

  test("ignores trailing zero coefficients", () => {
    near(polynomialUnitRoots([-0.25, 1, 0, 0]), [0.25]);
  });
});
