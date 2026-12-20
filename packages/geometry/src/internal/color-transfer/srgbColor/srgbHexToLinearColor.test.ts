import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { srgbHexToLinearColor } from "./srgbHexToLinearColor";

describe("srgbHexToLinearColor", (): void => {
  test("decodes IEC 61966-2-1 linear channels across the 0.04045 knee and normalizes mixed-case hex", (): void => {
    // Byte 10 -> 10/255 = 0.039215686 <= 0.04045 -> linear = (10 / 255) / 12.92;
    // Byte 128 -> 128/255 > 0.04045 -> linear = ((128 / 255 + 0.055) / 1.055)^2.4 (~0.2158605).
    const decoded = srgbHexToLinearColor("#0A80FF");
    assert.equal(decoded.hex, "#0a80ff");
    assert.equal(decoded.a, 1);
    assert.ok(Math.abs(decoded.r - 10 / 255 / 12.92) <= 1e-15);
    assert.ok(Math.abs(decoded.g - Math.pow((128 / 255 + 0.055) / 1.055, 2.4)) <= 1e-15);
    assert.ok(Math.abs(decoded.b - 1) <= 1e-15);
  });

  test("refuses malformed, shorthand, alpha-carrying, non-hexadecimal or empty strings", (): void => {
    assert.throws((): unknown => srgbHexToLinearColor("808080"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#fff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#808080ff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#gg0000"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor(""), /six-digit #RRGGBB/);
  });
});
