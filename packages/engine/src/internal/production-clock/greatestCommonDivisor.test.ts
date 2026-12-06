import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { greatestCommonDivisor } from "./greatestCommonDivisor";

describe("greatestCommonDivisor", (): void => {
  test("reduces the NTSC and film pairs by Euclid's algorithm", (): void => {
    assert.equal(greatestCommonDivisor(30_000, 1_001), 1);
    assert.equal(greatestCommonDivisor(48, 2), 2);
    assert.equal(greatestCommonDivisor(1_920, 1_080), 120);
  });

  test("is symmetric and returns the other term against zero", (): void => {
    assert.equal(greatestCommonDivisor(12, 18), greatestCommonDivisor(18, 12));
    assert.equal(greatestCommonDivisor(7, 0), 7);
    assert.equal(greatestCommonDivisor(0, 7), 7);
  });
});
