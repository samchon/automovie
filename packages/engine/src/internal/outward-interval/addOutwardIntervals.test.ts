import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addOutwardIntervals } from "./addOutwardIntervals";

describe("addOutwardIntervals", () => {
  test("widens an exact sum by one binary64 step each way", () => {
    // Below 4 the spacing is 2^-51; in [4, 8) it is 2^-50.
    assert.deepEqual(addOutwardIntervals([1, 2], [3, 4]), [4 - 2 ** -51, 6 + 2 ** -50]);
  });

  test("steps a zero end to the smallest subnormal", () => {
    assert.deepEqual(addOutwardIntervals([-1, 1], [1, 2]), [-Number.MIN_VALUE, 3 + 2 ** -51]);
  });

  test("refuses an overflowed sum", () => {
    assert.throws(
      () => addOutwardIntervals([Number.MAX_VALUE, Number.MAX_VALUE], [Number.MAX_VALUE, Number.MAX_VALUE]),
      /Adjacent binary64 needs a representable value/,
    );
  });
});
