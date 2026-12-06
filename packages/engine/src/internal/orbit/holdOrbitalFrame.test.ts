import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { holdOrbitalFrame } from "./holdOrbitalFrame";

describe("holdOrbitalFrame", () => {
  test("holds the pose with zero motion channels and copies its inputs", () => {
    const position = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const held = holdOrbitalFrame(position, rotation);
    assert.deepEqual(held, {
      transform: { position, rotation },
      velocity: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
    });
    held.transform.position.x = 9;
    assert.equal(position.x, 1);
    assert.notEqual(held.velocity, holdOrbitalFrame(position, rotation).velocity);
  });
});
