import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { assertImpactCoefficient } from "./assertImpactCoefficient";

describe("assertImpactCoefficient", () => {
  it("accepts the closed unit interval and refuses values outside it", () => {
    assertImpactCoefficient("a", "restitution", 0);
    assertImpactCoefficient("a", "restitution", 1);
    assert.throws(() => assertImpactCoefficient("a", "hardness", -0.01), RangeError);
    assert.throws(() => assertImpactCoefficient("b", "penetrability", 1.01), /impact body b penetrability/);
  });
});
