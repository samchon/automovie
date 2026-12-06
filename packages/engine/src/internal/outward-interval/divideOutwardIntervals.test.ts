import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { divideOutwardIntervals } from "./divideOutwardIntervals";

describe("divideOutwardIntervals", () => {
  test("encloses the extreme endpoint quotients", () => {
    // Quotients 1/4, 1/8, 1/2, 1/4: below 2^-3 the spacing is 2^-56, in [1/2, 1) it is 2^-53.
    assert.deepEqual(divideOutwardIntervals([1, 2], [4, 8]), [0.125 - 2 ** -56, 0.5 + 2 ** -53]);
  });

  test("refuses a denominator that reaches zero", () => {
    assert.throws(() => divideOutwardIntervals([1, 2], [0, 1]), /^Error: enclosure denominator is not positive$/);
    assert.throws(() => divideOutwardIntervals([1, 2], [-1, 1]), /enclosure denominator is not positive/);
  });
});
