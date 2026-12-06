import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { prepareOrbitAscent } from "./prepareOrbitAscent";

const BASE_ASCENT = {
  pad: { x: 10, y: 5, z: -20 },
  heading: 90,
  start: 2,
  payload: 200,
  pitchTime: 4,
  pitch: 15,
  coast: 1,
  stages: [
    { dry: 300, propellant: 500, impulse: 300, thrust: 30000 },
    { dry: 100, propellant: 200, impulse: 320, thrust: 12000 },
  ],
};

describe("prepareOrbitAscent", (): void => {
  test("computes staged burnouts, coast mass holds, detached terminal frames, and prograde heading", (): void => {
    // Stage 1: exhaust = 300 * g, flow = 30000 / (300 * g) = 100 / g kg/s -> duration = 5 * g s.
    // Stage 2: exhaust = 320 * g, flow = 12000 / (320 * g) = 37.5 / g kg/s -> duration = (200 / 37.5) * g s.
    const result = prepareOrbitAscent(BASE_ASCENT);
    assert.equal(result.success, true);
    if (!result.success) return;

    const burn1End: number = 2 + 5 * STANDARD_GRAVITY;
    const sep1: number = burn1End + 1;
    const burn2End: number = sep1 + (200 / 37.5) * STANDARD_GRAVITY;

    assert.equal(result.value.start, 2);
    assert.ok(Math.abs(result.value.burnouts[0]! - burn1End) <= 1e-11);
    assert.ok(Math.abs(result.value.separations[0]! - sep1) <= 1e-11);
    assert.ok(Math.abs(result.value.end - burn2End) <= 1e-11);

    // Total wet mass = 200 + (100 + 200) + (300 + 500) = 1300 kg before ignition; payload = 200 kg after cutoff.
    assert.equal(result.value.mass(0), 1300);
    assert.equal(result.value.thrust(0), 0);
    assert.equal(result.value.thrust(3), 30000);
    // During coast [burn1End, sep1), thrust is 0 and mass holds at spent[0] = 200 + 300 + 300 = 800 kg.
    assert.equal(result.value.thrust(burn1End + 0.5), 0);
    assert.equal(result.value.mass(burn1End + 0.5), 800);
    assert.equal(result.value.mass(result.value.end + 1), 200);

    // Heading 90° pitches along +X while Z stays at pad.z = -20; cutoff sample detaches its transform.
    const atEndA = result.value.at(result.value.end);
    const atEndB = result.value.at(result.value.end);
    assert.notEqual(atEndA.transform.position, atEndB.transform.position);
    assert.ok(atEndA.transform.position.x > 10);
    assert.ok(atEndA.transform.position.y > 5);
    assert.ok(Math.abs(atEndA.transform.position.z + 20) <= 1e-9);
  });

  test("refuses empty stages, sub-weight thrust, invalid pitch angles, and pitch after final cutoff", (): void => {
    assert.equal(prepareOrbitAscent({ ...BASE_ASCENT, stages: [] }).success, false);
    assert.equal(prepareOrbitAscent({ ...BASE_ASCENT, pitch: 90 }).success, false);
    assert.equal(prepareOrbitAscent({ ...BASE_ASCENT, pitchTime: 500 }).success, false);
    assert.equal(
      prepareOrbitAscent({
        ...BASE_ASCENT,
        stages: [{ dry: 300, propellant: 500, impulse: 300, thrust: 100 }],
      }).success,
      false,
    );
  });
});
