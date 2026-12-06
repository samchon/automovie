import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxSpan } from "./boxSpan";

describe("boxSpan", () => {
  test("sums the box's extents over its three axes", () => {
    assert.equal(boxSpan({ low: [0, 1, 2], high: [1, 4, 7] }), 9);
    assert.equal(boxSpan({ low: [-2, -2, -2], high: [-2, -2, -2] }), 0);
  });
});
