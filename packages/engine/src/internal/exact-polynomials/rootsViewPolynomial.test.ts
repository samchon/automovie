import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rootsViewPolynomial } from "./rootsViewPolynomial";

describe("rootsViewPolynomial", () => {
  test("finds the interior roots of a quadratic", () => {
    // (t - 1/4)(t - 3/4) = t^2 - t + 3/16.
    const roots: number[] = rootsViewPolynomial([3 / 16, -1, 1]);
    assert.equal(roots.length, 2);
    assert.ok(Math.abs(roots[0]! - 0.25) <= 1e-15);
    assert.ok(Math.abs(roots[1]! - 0.75) <= 1e-15);
  });

  test("solves a line directly", () => {
    assert.deepEqual(rootsViewPolynomial([-0.25, 1]), [0.25]);
    assert.deepEqual(rootsViewPolynomial([0.25, 1]), []);
  });

  test("returns no root for the zero polynomial or a constant", () => {
    assert.deepEqual(rootsViewPolynomial([0, 0, 0]), []);
    assert.deepEqual(rootsViewPolynomial([4, 0]), []);
  });

  test("rejects a degree above nine", () => {
    assert.throws(
      () => rootsViewPolynomial(new Array<number>(11).fill(1)),
      RangeError,
    );
  });
});
