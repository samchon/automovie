import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import { orbitAscentBurnMass } from "./orbitAscentBurnMass";

describe("orbitAscentBurnMass", (): void => {
  const burn: IOrbitAscentBurn = {
    start: 10,
    end: 30,
    separation: 0,
    propellant: 400,
    spent: 100,
    exhaust: 3000,
    thrust: 1e5,
  };

  test("burns the propellant linearly from full at ignition to none at cutoff", (): void => {
    assert.equal(orbitAscentBurnMass(burn, 10), 500);
    assert.equal(orbitAscentBurnMass(burn, 20), 300);
    assert.equal(orbitAscentBurnMass(burn, 30), 100);
  });
});
