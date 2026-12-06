import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRotorcraftAutorotation } from "./prepareRotorcraftAutorotation";

const VALID_AUTOROTATION = {
  position: { x: 0, y: 20, z: 0 },
  velocity: { x: 0, y: -6, z: 10 },
  time: 1,
  ground: 0,
  speed: 30,
  spin: "counterclockwise" as const,
  heading: 0,
  pitch: -5,
  flare: 8,
  sink: 2,
  keys: [
    {
      time: 3,
      position: { x: 0, y: 8, z: 16 },
      velocity: { x: 0, y: -4, z: 6 },
      pitch: 12,
      speed: 34,
    },
    {
      time: 5,
      position: { x: 0, y: 2, z: 24 },
      velocity: { x: 0, y: -1.5, z: 2 },
      pitch: 4,
      speed: 28,
    },
    {
      time: 7,
      position: { x: 0, y: 0, z: 26 },
      velocity: { x: 0, y: -1, z: 0 },
      pitch: 0,
      speed: 22,
    },
  ] as const,
};

describe("prepareRotorcraftAutorotation", (): void => {
  test("interpolates Hermite descent spans, holds boundary frames, and integrates unwrapped blade degrees", (): void => {
    const result = prepareRotorcraftAutorotation(VALID_AUTOROTATION);
    assert.equal(result.success, true);
    if (!result.success) return;

    assert.equal(result.value.start, 1);
    assert.equal(result.value.end, 7);
    assert.equal(result.value.tilt, 12);

    // Total blade angle over [1,3], [3,5], [5,7]:
    // rad = 2*(30+34)/2 + 2*(34+28)/2 + 2*(28+22)/2 = 64 + 62 + 50 = 176 rad -> 176 * 180 / pi degrees.
    const expectedTurn: number = (176 * 180) / Math.PI;
    assert.deepEqual(result.value.turns(1), [0]);
    assert.ok(Math.abs(result.value.turns(7)[0]! - expectedTurn) <= 1e-10);
    assert.deepEqual(result.value.rotors(0), [0]);
    assert.deepEqual(result.value.rotors(3), [34]);

    // Endpoint frames detach position and match cue positions/velocities.
    const flareSample = result.value.at(3);
    assert.deepEqual(flareSample.transform.position, { x: 0, y: 8, z: 16 });
    assert.deepEqual(flareSample.velocity, { x: 0, y: -4, z: 6 });
    assert.deepEqual(result.value.at(10).velocity, { x: 0, y: 0, z: 0 });
  });

  test("refuses rising vertical Bernstein controls, misplaced flare/touchdown heights, and excessive sink", (): void => {
    assert.equal(
      prepareRotorcraftAutorotation({ ...VALID_AUTOROTATION, sink: 0.5 }).success,
      false,
    );
    assert.equal(
      prepareRotorcraftAutorotation({
        ...VALID_AUTOROTATION,
        keys: [
          { ...VALID_AUTOROTATION.keys[0], position: { x: 0, y: 9, z: 16 } },
          VALID_AUTOROTATION.keys[1],
          VALID_AUTOROTATION.keys[2],
        ],
      }).success,
      false,
    );
    // Steep endpoint downward velocities relative to small drop force a positive middle Bernstein control!
    assert.equal(
      prepareRotorcraftAutorotation({
        ...VALID_AUTOROTATION,
        velocity: { x: 0, y: -25, z: 10 },
      }).success,
      false,
    );
  });
});
