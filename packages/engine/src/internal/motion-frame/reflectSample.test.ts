import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reflectSample } from "./reflectSample";

describe("reflectSample", () => {
  test("mirrors velocity and acceleration as vectors and angular velocity as a pseudovector", () => {
    const mirrored = reflectSample(
      {
        transform: { position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { x: 1, y: 2, z: 3 },
        angularVelocity: { x: 1, y: 2, z: 3 },
        acceleration: { x: -1, y: -2, z: 0 },
      },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0, w: 0 },
    );
    assert.deepEqual(mirrored.velocity, { x: 1, y: -2, z: 3 });
    assert.deepEqual(mirrored.angularVelocity, { x: -1, y: 2, z: -3 });
    assert.deepEqual(mirrored.acceleration, { x: -1, y: 2, z: 0 });
    assert.deepEqual(mirrored.transform.position, { x: 0, y: -2, z: 0 });
  });
});
