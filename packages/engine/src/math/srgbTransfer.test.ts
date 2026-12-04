import { AutoMovieEngineMath as MathEngine } from "@automovie/engine";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("sRGB transfer", () => {
  test("decodes ordered channels on both sides of the linear-to-power threshold", () => {
    for (const [swatch, expected, tolerance] of [
      ["#000000", [0, 0, 0], 0],
      ["#FFFFFF", [1, 1, 1], 0],
      ["#7D828C", [0.20507874, 0.22322796, 0.26225066], 1e-8],
      ["#0a0a0a", Array<number>(3).fill(10 / 255 / 12.92), 1e-15],
      ["#0b0b0b", Array<number>(3).fill(((11 / 255 + 0.055) / 1.055) ** 2.4), 1e-15],
    ] as const) {
      const color = MathEngine.srgbHexToLinearColor(swatch);
      for (const [index, value] of [color.r, color.g, color.b].entries())
        assert.ok(Math.abs(value - expected[index]!) <= tolerance);
      assert.equal(color.hex, swatch.toLowerCase());
      assert.equal(color.a, 1);
    }
  });

  test("encodes both transfer segments, clamps the gamut and preserves channel order", () => {
    for (const [value, expected] of [
      [0.001, "#030303"],
      [0.0031308, "#0a0a0a"],
      [0.0031309, "#0a0a0a"],
      [0.5, "#bcbcbc"],
    ] as const)
      assert.equal(MathEngine.linearColorToSrgbHex({ r: value, g: value, b: value }), expected);
    assert.equal(MathEngine.linearColorToSrgbHex({ r: 2, g: -1, b: 0.5 }), "#ff00bc");
    for (let byte = 0; byte < 256; byte++) {
      const channel = byte.toString(16).padStart(2, "0");
      const swatch = `#${channel.repeat(3)}`;
      assert.equal(MathEngine.linearColorToSrgbHex(MathEngine.srgbHexToLinearColor(swatch)), swatch);
    }
  });

  test("refuses strings outside one opaque six-digit swatch", () => {
    for (const swatch of ["7d828c", "#7d828", "#7d828cff", "#gg0000", ""])
      assert.throws(() => MathEngine.srgbHexToLinearColor(swatch), /is not one opaque six-digit #RRGGBB swatch/);
  });
});
