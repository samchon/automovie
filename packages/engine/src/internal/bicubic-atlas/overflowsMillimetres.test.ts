import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overflowsMillimetres } from "./overflowsMillimetres";

describe("overflowsMillimetres", () => {
  test("flags only metre values whose millimetre product leaves binary64", () => {
    assert.equal(overflowsMillimetres(1), false);
    assert.equal(overflowsMillimetres(-1.7e305), false);
    assert.equal(overflowsMillimetres(1.8e305), true);
    assert.equal(overflowsMillimetres(-Number.MAX_VALUE), true);
  });
});
