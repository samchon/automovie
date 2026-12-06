import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolation } from "./prepareInterpolation";

describe("prepareInterpolation", () => {
  const read = prepareInterpolation([0, 2, 4], [10, 20, 0]);
  test("passes through the knots and interpolates linearly between them", () => {
    assert.equal(read(0), 10);
    assert.equal(read(2), 20);
    assert.equal(read(1), 15);
    assert.equal(read(3), 10);
    assert.equal(read(4), 0);
  });
  test("extrapolates along the end intervals", () => {
    assert.equal(read(-2), 0);
    assert.equal(read(5), -10);
  });
});
