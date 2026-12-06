import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { dyadicUnits } from "./dyadicUnits";

describe("dyadicUnits", () => {
  test("counts a value in units of the smallest subnormal, 2^-1074", () => {
    assert.equal(dyadicUnits(Number.MIN_VALUE), 1n);
    assert.equal(dyadicUnits(6 * Number.MIN_VALUE), 6n);
    assert.equal(dyadicUnits(1), 1n << 1074n);
    assert.equal(dyadicUnits(0.75), 3n << 1072n);
    assert.equal(dyadicUnits(2 ** 52 + 1), ((1n << 52n) + 1n) << 1074n);
  });

  test("keeps the sign and maps both zeros to zero", () => {
    assert.equal(dyadicUnits(-0.75), -(3n << 1072n));
    assert.equal(dyadicUnits(0), 0n);
    assert.equal(dyadicUnits(-0), 0n);
  });

  test("is exact and additive where binary64 addition is exact", () => {
    for (const [a, b] of [
      [0.5, 0.25],
      [3, -1.125],
      [2 ** -1000, 2 ** -1001],
    ] as const)
      assert.equal(dyadicUnits(a + b), dyadicUnits(a) + dyadicUnits(b));
  });
});
