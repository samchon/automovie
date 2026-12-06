import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lowerFactor } from "./lowerFactor";

describe("lowerFactor", () => {
  test("steps one binary64 ulp toward zero and stops at zero", () => {
    assert.equal(lowerFactor(1), 1 - 2 ** -53);
    assert.equal(lowerFactor(0.5), 0.5 - 2 ** -54);
    assert.equal(lowerFactor(Number.MIN_VALUE), 0);
    assert.equal(lowerFactor(0), 0);
  });
});
