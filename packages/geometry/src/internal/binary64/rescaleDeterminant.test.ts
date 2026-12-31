import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { rescaleDeterminant } from "./rescaleDeterminant";

describe("rescaleDeterminant", (): void => {
  test("rescales without premature clamping when shift exceeds single-step binary64 exponent bounds", (): void => {
    assert.equal(rescaleDeterminant(powerOfTwo(-100), 1050), powerOfTwo(950));
    assert.equal(rescaleDeterminant(-powerOfTwo(-100), 1050), -powerOfTwo(950));
    assert.equal(rescaleDeterminant(powerOfTwo(100), -1100), powerOfTwo(-1000));
    assert.equal(rescaleDeterminant(-powerOfTwo(100), -1100), -powerOfTwo(-1000));
    assert.equal(rescaleDeterminant(Number.MIN_VALUE, 2097), powerOfTwo(1023));
    assert.equal(rescaleDeterminant(powerOfTwo(1023), -2097), Number.MIN_VALUE);
    // Clamping controls beyond binary64 range.
    assert.equal(rescaleDeterminant(1, 5000), Number.MAX_VALUE);
    assert.equal(rescaleDeterminant(-1, -5000), -Number.MIN_VALUE);
    // Avoid double subnormal rounding: 5.25 * 2^-562 shifted by -513 = 2.625 * 2^-1074 -> nearest 3 * MIN_VALUE.
    assert.equal(rescaleDeterminant(5.25 * powerOfTwo(-562), -513), 3 * Number.MIN_VALUE);
  });
});
