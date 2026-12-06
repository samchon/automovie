import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { assertImpactBody } from "./assertImpactBody";

const BODY = { mass: 1, velocity: { x: 0, y: 0, z: 0 }, restitution: 0.5, hardness: 0.5, penetrability: 0.5 };

describe("assertImpactBody", () => {
  it("checks the mass and each coefficient", () => {
    assertImpactBody("a", BODY);
    assert.throws(() => assertImpactBody("a", { ...BODY, mass: 0 }), /mass/);
    for (const key of ["restitution", "hardness", "penetrability"] as const)
      assert.throws(() => assertImpactBody("b", { ...BODY, [key]: 2 }), new RegExp(key));
  });
});
