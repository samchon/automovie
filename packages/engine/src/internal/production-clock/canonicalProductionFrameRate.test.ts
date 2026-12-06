import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";

describe("canonicalProductionFrameRate", (): void => {
  test("reads a scalar rate as n/1", (): void => {
    assert.deepEqual(canonicalProductionFrameRate(24), { numerator: 24, denominator: 1 });
  });

  test("reduces a fraction to lowest terms", (): void => {
    assert.deepEqual(canonicalProductionFrameRate({ numerator: 60_000, denominator: 2_002 }), {
      numerator: 30_000,
      denominator: 1_001,
    });
    assert.deepEqual(canonicalProductionFrameRate({ numerator: 48, denominator: 2 }), { numerator: 24, denominator: 1 });
  });

  test("refuses a non-positive scalar or term", (): void => {
    assert.throws(() => canonicalProductionFrameRate(0), /positive integer, but was 0/);
    assert.throws(() => canonicalProductionFrameRate(-24), /but was -24/);
    assert.throws(() => canonicalProductionFrameRate({ numerator: 24, denominator: 0 }), /24\/0 must use positive/);
    assert.throws(() => canonicalProductionFrameRate({ numerator: -1, denominator: 1 }), /-1\/1/);
  });
});
