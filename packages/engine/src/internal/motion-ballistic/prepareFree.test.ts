import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFree } from "./prepareFree";

describe("prepareFree", () => {
  test("reads a drag-free projectile's position and velocity in closed form", () => {
    const state = prepareFree({ x: 1, y: 2, z: 0 }, { x: 3, y: 4, z: -2 }, { x: 0, y: -8, z: 0 });
    assert.deepEqual(state(0).position, { x: 1, y: 2, z: 0 });
    assert.deepEqual(state(0).velocity, { x: 3, y: 4, z: -2 });
    // p + v t + g t^2 / 2 and v + g t at t = 0.5.
    assert.deepEqual(state(0.5).position, { x: 2.5, y: 3, z: -1 });
    assert.deepEqual(state(0.5).velocity, { x: 3, y: 0, z: -2 });
  });
});
