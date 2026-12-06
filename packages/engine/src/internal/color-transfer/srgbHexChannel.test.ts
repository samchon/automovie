import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { srgbHexChannel } from "./srgbHexChannel";

void test("writes black, white and mid grey as two lowercase digits", () => {
  assert.equal(srgbHexChannel(0), "00");
  assert.equal(srgbHexChannel(1), "ff");
  // IEC 61966-2-1 inverted: 128/255 decodes to ((128/255 + 0.055) / 1.055)^2.4.
  assert.equal(srgbHexChannel(((128 / 255 + 0.055) / 1.055) ** 2.4), "80");
  assert.equal(srgbHexChannel(0.0003), "01");
});

void test("clamps components outside the unit interval", () => {
  assert.equal(srgbHexChannel(-0.5), "00");
  assert.equal(srgbHexChannel(4), "ff");
});
