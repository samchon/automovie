import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { solveMotionTransferCubic } from "./solveMotionTransferCubic";

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length, `${actual} vs ${expected}`);
  actual.forEach((root, i) => assert.ok(Math.abs(root - expected[i]!) < 1e-12, `${actual} vs ${expected}`));
}

describe("solveMotionTransferCubic", () => {
  test("finds three positive real roots in ascending order (trigonometric branch)", () => {
    near(solveMotionTransferCubic(1, -6, 11, -6), [1, 2, 3]);
  });

  test("drops a negative root: (x + 1)(x - 2)(x - 4)", () => {
    near(solveMotionTransferCubic(1, -5, 2, 8), [2, 4]);
  });

  test("finds the one real root by Cardano: x^3 - 8", () => {
    near(solveMotionTransferCubic(1, 0, 0, -8), [2]);
  });

  test("finds a double root where the discriminant vanishes: (x - 1)^2 (x - 4)", () => {
    near(solveMotionTransferCubic(1, -6, 9, -4), [1, 4]);
  });

  test("factors out a zero root and solves the remaining quadratic: x (x - 1)(x - 3)", () => {
    near(solveMotionTransferCubic(1, -4, 3, 0), [0, 1, 3]);
  });

  test("falls back to a quadratic and a linear equation for a vanishing leading term", () => {
    near(solveMotionTransferCubic(0, 1, -5, 6), [2, 3]);
    near(solveMotionTransferCubic(0, 0, 2, -4), [2]);
    near(solveMotionTransferCubic(0, 1, 0, 1), []);
  });
});
