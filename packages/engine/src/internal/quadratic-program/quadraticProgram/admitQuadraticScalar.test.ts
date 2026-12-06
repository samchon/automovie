import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitQuadraticScalar } from "./admitQuadraticScalar";

describe("admitQuadraticScalar", () => {
  test("returns a magnitude below the 1e30 sentinel", () => {
    assert.equal(admitQuadraticScalar(-9.999999999999999e29), -9.999999999999999e29);
  });

  test("refuses the sentinel and beyond", () => {
    for (const value of [1e30, -1e30, Infinity])
      assert.throws(() => admitQuadraticScalar(value), /^Error: Quadratic coefficients must be smaller than 1e30\.$/);
  });
});
