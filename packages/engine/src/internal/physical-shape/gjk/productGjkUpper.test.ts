import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { productGjkUpper } from "./productGjkUpper";

describe("productGjkUpper", () => {
  it("rounds an inexact product up past the nearest-rounded value", () => {
    const a: number = 1 + 2 ** -30;
    // The exact square 1 + 2^-29 + 2^-60 lies just above its rounding.
    assert.equal(productGjkUpper(a, a, a * a), 1 + 2 ** -29 + Number.EPSILON);
    // -(1 + 2^-29 + 2^-60) rounds up to -(1 + 2^-29).
    assert.equal(productGjkUpper(a, -a, -a * a), -(1 + 2 ** -29));
  });

  it("keeps exact products, unit factors and zeros", () => {
    assert.equal(productGjkUpper(3, 7, 21), 21);
    assert.equal(productGjkUpper(-1, 0.1, -0.1), -0.1);
    assert.ok(Object.is(productGjkUpper(0, -5, -0), 0));
  });

  it("steps up when the error cannot be read in range", () => {
    const value: number = 3 * 2 ** -451;
    assert.ok(productGjkUpper(2 ** -451, 3, value) > value);
  });
});
