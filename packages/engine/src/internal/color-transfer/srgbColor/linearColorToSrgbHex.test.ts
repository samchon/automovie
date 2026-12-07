import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { linearColorToSrgbHex } from "./linearColorToSrgbHex";
import { srgbHexToLinearColor } from "./srgbHexToLinearColor";

describe("linearColorToSrgbHex", (): void => {
  test("clamps out-of-gamut components to [0, 1] and round-trips every 8-bit sRGB channel value", (): void => {
    assert.equal(linearColorToSrgbHex({ r: -0.5, g: 0, b: 1.5 }), "#0000ff");
    assert.equal(linearColorToSrgbHex({ r: 1, g: 1, b: 1 }), "#ffffff");

    for (let byte = 0; byte < 256; ++byte) {
      const hexByte = byte.toString(16).padStart(2, "0");
      const swatch = `#${hexByte}00ff`;
      const decoded = srgbHexToLinearColor(swatch);
      assert.equal(linearColorToSrgbHex(decoded), swatch, `byte ${byte}`);
    }
  });
});
