import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { squaredLength } from "./squaredLength";

describe("squaredLength", () => {
  test("sums the squared components", () => {
    assert.equal(squaredLength(1, -2, 2), 9);
    assert.equal(squaredLength(0.5, 0, 0), 0.25);
  });
});
