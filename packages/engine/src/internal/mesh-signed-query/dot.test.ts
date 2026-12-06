import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dot } from "./dot";

describe("dot", () => {
  test("sums the componentwise products from a positive zero", () => {
    assert.equal(dot([1, 2, 3], [4, -5, 6]), 12);
    assert.equal(dot([1, 0, 0], [0, 1, 0]), 0);
    // The sum starts at +0, so an all-negative-zero product sum is +0.
    assert.ok(Object.is(dot([-0, 0, 0], [1, 1, 1]), 0));
  });
});
