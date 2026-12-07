
import assert from "node:assert/strict";
import { test } from "vitest";
import { normalizeShadowFilter } from "./normalizeShadowFilter";

void test("maps both authored PCF spellings to one filter and preserves VSM", () => {
  assert.equal(normalizeShadowFilter("pcf"), "pcf");
  assert.equal(normalizeShadowFilter("pcfSoft"), "pcf");
  assert.equal(normalizeShadowFilter("vsm"), "vsm");
});
