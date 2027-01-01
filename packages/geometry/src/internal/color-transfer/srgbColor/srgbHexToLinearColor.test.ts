import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powBinary64 } from "../../binary64/binary64Operations";
import { linearColorToSrgbHex } from "./linearColorToSrgbHex";
import { srgbHexToLinearColor } from "./srgbHexToLinearColor";

const nextUp = (value: number): number => {
  if (value === 0) return Number.MIN_VALUE;
  const buffer = new ArrayBuffer(8);
  const f64 = new Float64Array(buffer);
  const u64 = new BigUint64Array(buffer);
  f64[0] = value;
  u64[0] += value > 0 ? 1n : -1n;
  return f64[0]!;
};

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

  test("matches independently established channel values on both sides of the 0.04045 knee", (): void => {
    // 10/255 <= 0.04045 (linear branch) and 11/255 > 0.04045 (power branch); literals worked out in decimal arithmetic.
    const low = srgbHexToLinearColor("#0a0a0a");
    const high = srgbHexToLinearColor("#0b0b0b");
    assert.ok(Object.is(low.r, 0.003035269835488375), `${low.r}`);
    // Reference for the represented binary64 base b = (11/255 + 0.055) / 1.055:
    // b = 0.09302109469380170914..., and the exact real power b^2.4 is
    // 0.00334653576389916004087..., whose nearest binary64 is 0.00334653576389916.
    // The two base operations are part of the input, not the reference error. The
    // remaining output error is fdlibm/V8 legacy pow rounding (below 2 ULP for
    // normal arguments) plus rounding the decimal literal (at most 0.5 ULP), so a
    // four-output-ULP bound is independent of the observed result.
    const exact = 0.00334653576389916;
    const ulp = Math.abs(nextUp(high.r) - high.r);
    assert.ok(Math.abs(high.r - exact) <= 4 * ulp, `${high.r} vs ${exact} (${Math.abs(high.r - exact) / ulp} ulps)`);
    assert.ok(low.r < high.r);
  });

  test("refuses malformed, shorthand, alpha-carrying, non-hexadecimal or empty strings", (): void => {
    assert.throws((): unknown => srgbHexToLinearColor("808080"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#fff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#808080ff"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor("#gg0000"), /six-digit #RRGGBB/);
    assert.throws((): unknown => srgbHexToLinearColor(""), /six-digit #RRGGBB/);
  });
});
