import assert from "node:assert/strict";
import { test } from "node:test";

import { heldPhoneMillimetres } from "./heldPhoneMillimetres";

test("writes metres as millimetres to three decimals", () => {
  assert.equal(heldPhoneMillimetres(0.0125), "12.500");
  assert.equal(heldPhoneMillimetres(0), "0.000");
  assert.equal(heldPhoneMillimetres(-0.002), "-2.000");
  assert.equal(heldPhoneMillimetres(1.23456789), "1234.568");
});
