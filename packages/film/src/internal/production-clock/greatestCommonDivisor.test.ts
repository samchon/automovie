import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { greatestCommonDivisor } from "./greatestCommonDivisor";

describe("greatestCommonDivisor", (): void => {
  test("reduces the NTSC and film pairs by Euclid's algorithm and leaves zero as the identity", (): void => {
    assert.equal(greatestCommonDivisor(30_000, 1_001), 1);
    assert.equal(greatestCommonDivisor(48, 2), 2);
    assert.equal(greatestCommonDivisor(7, 0), 7);
    assert.equal(greatestCommonDivisor(1920, 1080), 120);
    assert.equal(greatestCommonDivisor(12, 18), 6);
    assert.equal(greatestCommonDivisor(18, 12), 6);
    assert.equal(greatestCommonDivisor(0, 7), 7);
  });
});
