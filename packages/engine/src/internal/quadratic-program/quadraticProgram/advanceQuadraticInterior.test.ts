import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { advanceQuadraticInterior } from "./advanceQuadraticInterior";

describe("advanceQuadraticInterior", () => {
  test("adds the scaled direction to each entry in place", () => {
    const values: Float64Array = Float64Array.of(1, 2);
    advanceQuadraticInterior(values, Float64Array.of(3, -4), 0.5, new Float64Array(2));
    assert.deepEqual(Array.from(values), [2.5, 0]);
  });

  test("keeps the product's rounding error before storing", () => {
    // (1 + 2^-30)^2 = 1 + 2^-29 + 2^-60 rounds to 1 + 2^-29, so a plain
    // update of −(1 + 2^-29) gives 0; the carried error leaves 2^-60.
    const values: Float64Array = Float64Array.of(-(1 + 2 ** -29));
    advanceQuadraticInterior(values, Float64Array.of(1 + 2 ** -30), 1 + 2 ** -30, new Float64Array(2));
    assert.equal(values[0], 2 ** -60);
  });
});
