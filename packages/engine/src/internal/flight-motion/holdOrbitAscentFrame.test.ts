import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { holdOrbitAscentFrame } from "./holdOrbitAscentFrame";

describe("holdOrbitAscentFrame", (): void => {
  test("holds the pose at rest in fresh objects", (): void => {
    const transform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const held = holdOrbitAscentFrame(transform);
    assert.deepEqual(held, {
      transform,
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
    assert.notEqual(held.transform.position, transform.position);
    assert.notEqual(held.transform.rotation, transform.rotation);
  });
});
