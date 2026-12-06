import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { negativeReach } from "./negativeReach";

describe("negativeReach", (): void => {
  test("returns the magnitude below zero, or zero", (): void => {
    assert.equal(negativeReach({ min: -0.5, max: 1 }), 0.5);
    assert.equal(negativeReach({ min: 0.25, max: 1 }), 0);
    assert.equal(negativeReach(null), 0);
  });
});
