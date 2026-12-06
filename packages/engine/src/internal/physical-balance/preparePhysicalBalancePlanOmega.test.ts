import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalancePlanOmega } from "./preparePhysicalBalancePlanOmega";

describe("preparePhysicalBalancePlanOmega", () => {
  const profile: AutoMovieEnginePhysicalBalance.IPlanSense["profile"] = { mass: 1, segments: [] };
  const sense = (y: number): AutoMovieEnginePhysicalBalance.IPlanSense =>
    ({
      profile,
      targets: {},
      command: {
        center: { x: 0.3, y, z: -0.2 },
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
      },
      center: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      gravity: 9.81,
      floor: 0.02,
      time: 0,
    }) as unknown as AutoMovieEnginePhysicalBalance.IPlanSense;
  const state: IAutoMoviePhysicalRecoveryState = { last: "supported", steps: [], offsets: {} };
  const omega = preparePhysicalBalancePlanOmega(profile);

  test("reads sqrt(g / z0) over the authored centre's height above the floor", () => {
    assert.ok(Math.abs(omega(sense(1), state) - Math.sqrt(9.81 / 0.98)) < 1e-12);
  });

  test("raises the height by the landed root offset", () => {
    assert.ok(
      Math.abs(
        omega(sense(1), { ...state, rootOffset: { x: 0, y: 0.1, z: 0 } }) -
          Math.sqrt(9.81 / 1.08),
      ) < 1e-12,
    );
  });

  test("keeps the rate finite for a centre on or under the floor", () => {
    assert.ok(Math.abs(omega(sense(0), state) - Math.sqrt(9.81 / 1e-6)) < 1e-9);
  });
});
