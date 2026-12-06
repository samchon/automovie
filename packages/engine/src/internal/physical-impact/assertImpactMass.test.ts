import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { assertImpactMass } from "./assertImpactMass";

describe("assertImpactMass", () => {
  it("accepts a positive mass and refuses zero or negative mass", () => {
    assertImpactMass("a", 1e-9);
    assert.throws(() => assertImpactMass("a", 0), RangeError);
    assert.throws(() => assertImpactMass("b", -1), /impact body b mass/);
  });
});
