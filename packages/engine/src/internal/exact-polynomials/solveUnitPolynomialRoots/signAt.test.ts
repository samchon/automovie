import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { signAt } from "./signAt";

describe("signAt", () => {
  const one = { numerator: 1n, denominator: 1n };

  test("returns the value's sign", () => {
    assert.equal(signAt([-2n, 0n, 1n], one), -1);
    assert.equal(signAt([-2n, 0n, 1n], { numerator: 2n, denominator: 1n }), 1);
  });

  test("returns zero at a root without a side", () => {
    assert.equal(signAt([-1n, 1n], one), 0);
  });

  test("reads the sign beside a simple root from the slope", () => {
    // x - 1 is negative left of 1 and positive right of it.
    assert.equal(signAt([-1n, 1n], one, -1), -1);
    assert.equal(signAt([-1n, 1n], one, 1), 1);
  });

  test("reads the sign beside a double root from the curvature", () => {
    // (x - 1)^2 is positive on both sides of 1.
    assert.equal(signAt([1n, -2n, 1n], one, -1), 1);
    assert.equal(signAt([1n, -2n, 1n], one, 1), 1);
  });

  test("returns zero for the zero polynomial", () => {
    assert.equal(signAt([], one, 1), 0);
  });
});
