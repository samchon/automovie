import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { grainDeviation } from "./grainDeviation";

void test("measures the smaller turn between two 180-periodic grains", (): void => {
  assert.equal(grainDeviation(10, 0), 10);
  assert.equal(grainDeviation(0, 170), 10);
  assert.equal(grainDeviation(90, -90), 0);
  assert.equal(grainDeviation(45, 135), 90);
});
