import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_HARDNESS } from "./DEFAULT_HARDNESS";
import { DEFAULT_PENETRABILITY } from "./DEFAULT_PENETRABILITY";
import { impactBody } from "./impactBody";

const v = { x: 1, y: 0, z: 0 };

describe("impactBody", (): void => {
  test("carries mass, restitution and the measured velocity with the default coefficients", (): void => {
    assert.deepEqual(impactBody({ mass: 70, centerOfMass: null, restitution: 0.3 }, v, "a"), {
      mass: 70,
      velocity: v,
      restitution: 0.3,
      hardness: DEFAULT_HARDNESS,
      penetrability: DEFAULT_PENETRABILITY,
    });
  });

  test("throws for a missing body or an undeclared restitution", (): void => {
    assert.throws(() => impactBody(null, v, "a"), /actor "a" has no authored body/);
    assert.throws(() => impactBody({ mass: 1, centerOfMass: null }, v, "b"), /body "b" has no declared restitution/);
  });
});
