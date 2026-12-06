import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { isGjkZeroInterval } from "./isGjkZeroInterval";

describe("isGjkZeroInterval", () => {
  it("accepts only an interval of zeros, of either sign", () => {
    assert.equal(isGjkZeroInterval([0, 0]), true);
    assert.equal(isGjkZeroInterval([-0, 0]), true);
    assert.equal(isGjkZeroInterval([0, Number.MIN_VALUE]), false);
    assert.equal(isGjkZeroInterval([-Number.MIN_VALUE, 0]), false);
  });
});
