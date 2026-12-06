import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { rotorcraftPrepare } from "./rotorcraftPrepare";

const ROTORS = [
  { position: { x: 0.2, y: 0, z: 0.2 }, spin: "clockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: -0.2, y: 0, z: -0.2 }, spin: "clockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: 0.2, y: 0, z: -0.2 }, spin: "counterclockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: -0.2, y: 0, z: 0.2 }, spin: "counterclockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
];

describe("rotorcraftPrepare", (): void => {
  test("computes constant-tilt rotor equilibrium for uniform acceleration and delegates variable cubics", (): void => {
    // Constant acceleration a_z = 2 m/s^2 over [0, 2]: v(0) = (0,0,0), v(2) = (0,0,4), p(2) = (0,5,4).
    // Lift = (0, g, 2) -> tilt = atan2(2, g) * 180 / pi, speed = sqrt((4 * hypot(g, 2) / 4) / 0.01) = 10 * sqrt(hypot(g, 2)).
    const constantAccel = rotorcraftPrepare({
      mass: 4,
      inertia: { x: 0.05, y: 0.08, z: 0.05 },
      rotors: ROTORS,
      tilt: 30,
      waypoints: [
        { time: 0, position: { x: 0, y: 5, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, heading: 0 },
        { time: 2, position: { x: 0, y: 5, z: 4 }, velocity: { x: 0, y: 0, z: 4 }, heading: 360 },
      ],
    });
    assert.equal(constantAccel.success, true);
    if (!constantAccel.success) return;

    const expectedTilt: number = (Math.atan2(2, STANDARD_GRAVITY) * 180) / Math.PI;
    const expectedSpeed: number = 10 * Math.sqrt(Math.hypot(STANDARD_GRAVITY, 2));
    assert.ok(Math.abs(constantAccel.value.tilt - expectedTilt) <= 1e-11);
    assert.ok(Math.abs(constantAccel.value.rotors(1)[0]! - expectedSpeed) <= 1e-11);
    assert.ok(constantAccel.value.turns(1)[0]! < 0 && constantAccel.value.turns(1)[2]! > 0);
    assert.deepEqual(constantAccel.value.at(1).transform.position, { x: 0, y: 5, z: 1 });
  });

  test("refuses non-zero start time, changing headings, missing velocities on moving waypoints, and unbalanced rotors", (): void => {
    const base = {
      mass: 4,
      inertia: { x: 0.05, y: 0.08, z: 0.05 },
      rotors: ROTORS,
      tilt: 30,
      waypoints: [
        { time: 0, position: { x: 0, y: 5, z: 0 } },
        { time: 2, position: { x: 0, y: 5, z: 0 } },
      ],
    };
    assert.equal(
      rotorcraftPrepare({
        ...base,
        waypoints: [
          { time: 1, position: { x: 0, y: 5, z: 0 } },
          { time: 2, position: { x: 0, y: 5, z: 0 } },
        ],
      }).success,
      false,
    );
    assert.equal(
      rotorcraftPrepare({
        ...base,
        waypoints: [
          { time: 0, position: { x: 0, y: 5, z: 0 }, heading: 0 },
          { time: 2, position: { x: 0, y: 5, z: 0 }, heading: 90 },
        ],
      }).success,
      false,
    );
    assert.equal(
      rotorcraftPrepare({
        ...base,
        waypoints: [
          { time: 0, position: { x: 0, y: 5, z: 0 } },
          { time: 2, position: { x: 0, y: 5, z: 2 } },
        ],
      }).success,
      false,
    );
    assert.equal(rotorcraftPrepare({ ...base, rotors: ROTORS.slice(0, 3) }).success, false);
  });
});
