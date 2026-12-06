import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { finiteWeights } from "./finiteWeights";

describe("finiteWeights", () => {
  test("accepts a row of finite weights, an empty row included", () => {
    assert.equal(finiteWeights([1, -2, 0, 1e300]), true);
    assert.equal(finiteWeights([]), true);
  });

  test("rejects a row with an overflowed weight of either sign", () => {
    assert.equal(finiteWeights([1, Infinity]), false);
    assert.equal(finiteWeights([-Infinity, 0]), false);
  });
});
