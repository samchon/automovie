import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyOutwardIntervals } from "./multiplyOutwardIntervals";

describe("multiplyOutwardIntervals", () => {
  test("encloses the extreme endpoint products", () => {
    // Products -8, -10, 12, 15; in [8, 16) the spacing is 2^-49.
    assert.deepEqual(multiplyOutwardIntervals([-2, 3], [4, 5]), [-10 - 2 ** -49, 15 + 2 ** -49]);
  });

  test("encloses a product of two negative intervals", () => {
    // Products 2, 4, 4, 8: below 2 the spacing is 2^-52, in [8, 16) it is 2^-49.
    assert.deepEqual(multiplyOutwardIntervals([-2, -1], [-4, -2]), [2 - 2 ** -52, 8 + 2 ** -49]);
  });
});
