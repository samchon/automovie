import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { polynomialRange } from "./polynomialRange";

describe("polynomialRange", () => {
  test("reads endpoint and interior extrema on [0, 1]", () => {
    const range = polynomialRange([0, 1, -1]);
    assert.ok(range !== null);
    assert.equal(range.minimum, 0);
    assert.ok(nclose(range.maximum, 0.25, 1e-15));
    assert.deepEqual(polynomialRange([2, -3]), { minimum: -1, maximum: 2 });
  });

  test("ignores stationary points outside the unit interval", () => {
    assert.deepEqual(polynomialRange([0, -4, 1]), { minimum: -3, maximum: 0 });
  });

  test("refuses an overflowing coefficient or derivative", () => {
    assert.equal(polynomialRange([Infinity, 1]), null);
    assert.equal(polynomialRange([0, 1, Number.MAX_VALUE]), null);
  });
});
