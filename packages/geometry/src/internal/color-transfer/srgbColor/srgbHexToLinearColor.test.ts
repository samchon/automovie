import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powBinary64 } from "../../binary64/binary64Operations";
import { linearColorToSrgbHex } from "./linearColorToSrgbHex";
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

  test("matches IEC 61966-2-1 bit-for-bit and round-trips through linearColorToSrgbHex for all 256 byte values", (): void => {
    for (let byte: number = 0; byte < 256; ++byte) {
      const pair: string = byte.toString(16).padStart(2, "0");
      const upper: string = `#${pair.toUpperCase()}${pair.toUpperCase()}${pair.toUpperCase()}`;
      const decoded = srgbHexToLinearColor(upper);
      const component: number = byte / 255;
      const expected: number = component <= 0.04045
        ? component / 12.92
        : powBinary64((component + 0.055) / 1.055, 2.4);
      assert.ok(Object.is(decoded.r, expected), `r mismatch at byte ${byte}`);
      assert.ok(Object.is(decoded.g, expected), `g mismatch at byte ${byte}`);
      assert.ok(Object.is(decoded.b, expected), `b mismatch at byte ${byte}`);
      assert.equal(decoded.hex, `#${pair}${pair}${pair}`);
      assert.equal(linearColorToSrgbHex(decoded), decoded.hex);
    }
  });

  test("refuses malformed, shorthand, alpha-carrying, non-hexadecimal or empty strings", (): void => {
    assert.throws((): unknown => srgbHexToLinearColor("808080"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#fff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#808080ff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#gg0000"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor(""), /six-digit #RRGGBB/);
  });
});
