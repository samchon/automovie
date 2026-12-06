import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { estimateClosedFormRoots } from "./estimateClosedFormRoots";

describe("estimateClosedFormRoots", () => {
  test("solves a line", () => {
    // 4x - 1.
    assert.deepEqual(estimateClosedFormRoots([-1n, 4n]), [0.25]);
  });

  test("solves a quadratic by its half-linear form", () => {
    // 8x^2 - 6x + 1 = 8(x - 1/4)(x - 1/2).
    assert.deepEqual(estimateClosedFormRoots([1n, -6n, 8n]), [0.5, 0.25]);
  });

  test("solves a cubic with a double root on a zero discriminant", () => {
    // x^3 - 3x + 2 = (x - 1)^2 (x + 2).
    assert.deepEqual(estimateClosedFormRoots([2n, -3n, 0n, 1n]), [-2, 1]);
  });

  test("solves a cubic with one real root", () => {
    // x^3 - 8.
    assert.deepEqual(estimateClosedFormRoots([-8n, 0n, 0n, 1n]), [2]);
  });

  test("solves a cubic with three real roots trigonometrically", () => {
    // x^3 - x has roots 1, -1 and 0 in the order of the three phases.
    const roots: number[] = estimateClosedFormRoots([0n, -1n, 0n, 1n]);
    [1, -1, 0].forEach((root: number, i: number): void =>
      assert.ok(Math.abs(roots[i]! - root) <= 1e-15, `${roots[i]}`),
    );
  });
});
