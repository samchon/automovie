import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { svgNumber } from "./svgNumber";

void test("writes three fixed decimals after rounding to the thousandth", (): void => {
  assert.equal(svgNumber(1), "1.000");
  assert.equal(svgNumber(0.12345), "0.123");
  assert.equal(svgNumber(2.0006), "2.001");
  assert.equal(svgNumber(-3.25), "-3.250");
});
