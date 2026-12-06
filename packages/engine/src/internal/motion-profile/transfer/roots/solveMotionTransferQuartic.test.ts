import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { solveMotionTransferQuartic } from "./solveMotionTransferQuartic";

function near(actual: readonly number[], expected: readonly number[], tolerance: number = 1e-10): void {
  assert.equal(actual.length, expected.length, `${actual} vs ${expected}`);
  actual.forEach((root, i) => assert.ok(Math.abs(root - expected[i]!) < tolerance, `${actual} vs ${expected}`));
}

describe("solveMotionTransferQuartic", () => {
  test("finds four positive roots of (x - 1)(x - 2)(x - 3)(x - 4) by Ferrari's resolvent", () => {
    near(solveMotionTransferQuartic(-10, 35, -50, 24), [1, 2, 3, 4]);
  });

  test("keeps only the nonnegative roots of (x + 1)(x - 2)(x + 3)(x - 5)", () => {
    near(solveMotionTransferQuartic(-3, -15, 19, 30), [2, 5]);
  });

  test("factors x^2 out when the two low coefficients vanish: x^2 (x - 1)(x - 2)", () => {
    near(solveMotionTransferQuartic(-3, 2, 0, 0), [0, 1, 2]);
  });

  test("solves x (x^3 + c) directly: x^4 - 8 x", () => {
    near(solveMotionTransferQuartic(0, 0, -8, 0), [0, 2]);
  });

  test("returns no root for a quartic without real roots: x^4 + 1", () => {
    near(solveMotionTransferQuartic(0, 0, 0, 1), []);
  });
});
