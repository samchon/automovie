import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { roundDyadicQuotient } from "./roundDyadicQuotient";

describe("roundDyadicQuotient", () => {
  test("returns zero for a zero numerator", () => {
    assert.equal(roundDyadicQuotient(0n, 1n, 5), 0);
  });
  test("matches correctly rounded binary64 division", () => {
    assert.equal(roundDyadicQuotient(1n, 3n, 0), 1 / 3);
    assert.equal(roundDyadicQuotient(2n, 3n, -1), 1 / 3);
    assert.equal(roundDyadicQuotient(5n, 7n, -3), 5 / 7 / 8);
  });
  test("breaks normal ties to the even significand", () => {
    // 1 + 2^-53 lies halfway between 1 and 1 + 2^-52.
    assert.equal(roundDyadicQuotient((1n << 53n) + 1n, 1n, -53), 1);
    // 1 + 3 * 2^-53 lies halfway between 1 + 2^-52 and 1 + 2^-51.
    assert.equal(roundDyadicQuotient((1n << 53n) + 3n, 1n, -53), 1 + 2 ** -51);
  });
  test("rounds on the subnormal grid", () => {
    assert.equal(roundDyadicQuotient(1n, 1n, -1074), Number.MIN_VALUE);
    // Half of the smallest subnormal ties to even zero.
    assert.equal(roundDyadicQuotient(1n, 1n, -1075), 0);
    // Three quarters of the smallest subnormal rounds up to it.
    assert.equal(roundDyadicQuotient(3n, 1n, -1076), Number.MIN_VALUE);
  });
});
