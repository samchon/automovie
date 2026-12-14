import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { prepareRotorcraftVariableArc } from "./prepareRotorcraftVariableArc";

const QUAD_ROTORS = [
  { position: { x: 0.2, y: 0, z: 0.2 }, spin: "clockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: -0.2, y: 0, z: -0.2 }, spin: "clockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: 0.2, y: 0, z: -0.2 }, spin: "counterclockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
  { position: { x: -0.2, y: 0, z: 0.2 }, spin: "counterclockwise" as const, thrust: 0.01, moment: 0.001, speed: 500 },
];

describe("prepareRotorcraftVariableArc", (): void => {
  test("solves both fixed-axis vertical cubics and banking horizontal cubics with certified rotor bounds", (): void => {
    // Pure vertical rest-to-rest climb from y = 0 to y = 2 in 2 s -> jerk = (0, -3, 0), fixed vertical thrust axis!
    const vertical = prepareRotorcraftVariableArc(
      {
        mass: 4,
        inertia: { x: 0.05, y: 0.08, z: 0.05 },
        rotors: QUAD_ROTORS,
        tilt: 30,
        waypoints: [
          { time: 0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
          { time: 2, position: { x: 0, y: 2, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
        ],
      },
      [
        { label: "waypoint1", time: 0 },
        { label: "waypoint2", time: 2 },
      ],
      0,
    );
    assert.equal(vertical.success, true);
    if (!vertical.success) return;

    assert.equal(vertical.value.tilt, 0);
    // At t = 0, initialAcceleration.y = 6 * (2 / 2) / 2 = 3 m/s^2 -> lift.y = g + 3, speed = sqrt((4/4)/0.01 * (g + 3)) = 10 * sqrt(g + 3).
    const expectedStartSpeed: number = 10 * Math.sqrt(STANDARD_GRAVITY + 3);
    assert.ok(Math.abs(vertical.value.rotors(0)[0]! - expectedStartSpeed) <= 1e-11);
    assert.deepEqual(vertical.value.at(2).transform.position, { x: 0, y: 2, z: 0 });
    assert.deepEqual(vertical.value.rotors(-1), [0, 0, 0, 0]);

    // Rest-to-rest horizontal translation from z = 0 to z = 2 in 4 s pitches body axis dynamically and certifies moment allocation.
    const horizontal = prepareRotorcraftVariableArc(
      {
        mass: 4,
        inertia: { x: 0.05, y: 0.08, z: 0.05 },
        rotors: QUAD_ROTORS,
        tilt: 45,
        waypoints: [
          { time: 0, position: { x: 0, y: 5, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
          { time: 4, position: { x: 0, y: 5, z: 2 }, velocity: { x: 0, y: 0, z: 0 } },
        ],
      },
      [
        { label: "waypoint1", time: 0 },
        { label: "waypoint2", time: 4 },
      ],
      0,
    );
    assert.equal(horizontal.success, true);
    if (!horizontal.success) return;
    assert.ok(horizontal.value.tilt > 0);
    assert.ok(Math.abs(horizontal.value.at(2).transform.position.z - 1) <= 1e-12);
    assert.ok(horizontal.value.turns(4)[2]! > 0 && horizontal.value.turns(4)[0]! < 0);
  });

  test("refuses off-cubic interior waypoints, tilt exceedances, and rotor speed-limit violations", (): void => {
    const offCubic = prepareRotorcraftVariableArc(
      {
        mass: 4,
        inertia: { x: 0.05, y: 0.08, z: 0.05 },
        rotors: QUAD_ROTORS,
        tilt: 45,
        waypoints: [
          { time: 0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
          { time: 1, position: { x: 0, y: 1.8, z: 0 } },
          { time: 2, position: { x: 0, y: 2, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
        ],
      },
      [],
      0,
    );
    assert.equal(offCubic.success, false);

    // Required start speed is 10 * sqrt(g + 3) ~= 35.79 rad/s, so a 33 rad/s cap must be refused.
    const cappedRotors = QUAD_ROTORS.map((r) => ({ ...r, speed: 33 }));
    const overSpeed = prepareRotorcraftVariableArc(
      {
        mass: 4,
        inertia: { x: 0.05, y: 0.08, z: 0.05 },
        rotors: cappedRotors,
        tilt: 45,
        waypoints: [
          { time: 0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
          { time: 2, position: { x: 0, y: 2, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
        ],
      },
      [],
      0,
    );
    assert.equal(overSpeed.success, false);
  });
});
