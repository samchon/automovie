import { assert, test } from "../../../../../test/src/support/unit";

import { normalizeShadowFilter } from "./normalizeShadowFilter";

void test("maps both authored PCF spellings to one filter and preserves VSM", () => {
  assert.equal(normalizeShadowFilter("pcf"), "pcf");
  assert.equal(normalizeShadowFilter("pcfSoft"), "pcf");
  assert.equal(normalizeShadowFilter("vsm"), "vsm");
});
