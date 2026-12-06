import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localProductArchetypeMassArithmetic } from "./localProductArchetypeMassArithmetic";
import { meanArchetypeMassArithmetic } from "./meanArchetypeMassArithmetic";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { ratioArchetypeMassArithmetic } from "./ratioArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { weightedProductArchetypeMassArithmetic } from "./weightedProductArchetypeMassArithmetic";

describe("Mass arithmetic", (): void => {
  test("preserves a subnormal product and admits exact local weights", (): void => {
    const least: number = Number.MIN_VALUE;
    assert.equal(productArchetypeMassArithmetic(-least, 0.5, 4), -2 * least);
    assert.equal(localProductArchetypeMassArithmetic(least, 2), 2 * least);
    assert.equal(localProductArchetypeMassArithmetic(least, 1.5), null);
    assert.equal(weightedProductArchetypeMassArithmetic(least, 1, 2, 2)(-2, 4), -2 * least);
  });

  test("recovers finite sums and ratios even when an unscaled intermediate overflows", (): void => {
    const largest: number = Number.MAX_VALUE;
    assert.equal(sumArchetypeMassArithmetic([largest, largest, -largest]), largest);
    assert.equal(ratioArchetypeMassArithmetic(largest, 2, largest, 8), 0.25);
    assert.deepEqual(normalizationArchetypeMassArithmetic([largest, largest / 2]), { scale: largest, total: 1.5 });
  });

  test("preserves weighted coordinates through extreme scaling and cancellation", (): void => {
    assert.equal(meanArchetypeMassArithmetic([Number.MAX_VALUE, 0], [Number.MIN_VALUE, Number.MAX_VALUE]), Number.MIN_VALUE);
    assert.equal(meanArchetypeMassArithmetic([2 ** 54, 1, -(2 ** 54)], [1, 1, 1], true), 1 / 3);
    assert.throws(() => meanArchetypeMassArithmetic([1], [0]));
  });
});
