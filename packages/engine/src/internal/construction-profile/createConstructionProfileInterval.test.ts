import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileInterval } from "./createConstructionProfileInterval";

describe("createConstructionProfileInterval", () => {
  test("accepts an increasing interval", () => {
    assert.equal(createConstructionProfileInterval([0, 1]), true);
    assert.equal(createConstructionProfileInterval([-3, -2]), true);
  });

  test("refuses a collapsed or reversed clock", () => {
    assert.equal(createConstructionProfileInterval([1, 1]), false);
    assert.equal(createConstructionProfileInterval([2, 1]), false);
  });

  test("refuses a width whose subtraction overflows", () => {
    assert.equal(createConstructionProfileInterval([-Number.MAX_VALUE, Number.MAX_VALUE]), false);
  });
});
