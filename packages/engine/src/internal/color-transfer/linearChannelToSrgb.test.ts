import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { linearChannelToSrgb } from "./linearChannelToSrgb";

void test("follows the IEC 61966-2-1 sRGB transfer on both pieces", () => {
  assert.equal(linearChannelToSrgb(0), 0);
  assert.equal(linearChannelToSrgb(0.001), 0.001 * 12.92);
  assert.equal(linearChannelToSrgb(0.0031308), 0.0031308 * 12.92);
  assert.ok(Math.abs(linearChannelToSrgb(1) - 1) < 1e-15);
  // Mid grey 0.18 linear is about 0.4614 encoded.
  assert.ok(Math.abs(linearChannelToSrgb(0.18) - (1.055 * 0.18 ** (1 / 2.4) - 0.055)) < 1e-15);
});

void test("meets the linear piece continuously at the break point", () => {
  const below = linearChannelToSrgb(0.0031308);
  const above = linearChannelToSrgb(0.0031308 + 1e-12);
  assert.ok(Math.abs(above - below) < 1e-6);
});

void test("inverts the sRGB decoding curve", () => {
  for (const encoded of [0.02, 0.2, 0.5, 0.9]) {
    const linear = encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4;
    assert.ok(Math.abs(linearChannelToSrgb(linear) - encoded) < 1e-12);
  }
});
