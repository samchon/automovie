import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ArchetypeMassArithmetic as Arithmetic } from "./ArchetypeMassArithmetic";

describe("Mass arithmetic", (): void => {
  test("preserves a subnormal product and admits exact local weights", (): void => {
    const least: number = Number.MIN_VALUE;
    assert.equal(Arithmetic.product(-least, 0.5, 4), -2 * least);
    assert.equal(Arithmetic.localProduct(least, 2), 2 * least);
    assert.equal(Arithmetic.localProduct(least, 1.5), null);
    assert.equal(Arithmetic.weightedProduct(least, 1, 2, 2)(-2, 4), -2 * least);
  });

  test("recovers finite sums and ratios even when an unscaled intermediate overflows", (): void => {
    const largest: number = Number.MAX_VALUE;
    assert.equal(Arithmetic.sum([largest, largest, -largest]), largest);
    assert.equal(Arithmetic.ratio(largest, 2, largest, 8), 0.25);
    assert.deepEqual(Arithmetic.normalization([largest, largest / 2]), { scale: largest, total: 1.5 });
  });

  test("preserves weighted coordinates through extreme scaling and cancellation", (): void => {
    assert.equal(Arithmetic.mean([Number.MAX_VALUE, 0], [Number.MIN_VALUE, Number.MAX_VALUE]), Number.MIN_VALUE);
    assert.equal(Arithmetic.mean([2 ** 54, 1, -(2 ** 54)], [1, 1, 1], true), 1 / 3);
    assert.throws(() => Arithmetic.mean([1], [0]));
  });
});
