import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { turnAbout } from "./turnAbout";

const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("turnAbout", () => {
  test("swings the position about the pivot and turns the rotation in world axes", () => {
    // A quarter turn about +Y carries +X to -Z.
    const turned = turnAbout({ position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, { x: 2, y: 0, z: 0 }, quarterY);
    assert.ok(Math.abs(turned.position.x - 2) < 1e-15);
    assert.equal(turned.position.y, 1);
    assert.ok(Math.abs(turned.position.z + 1) < 1e-15);
    assert.deepEqual(turned.rotation, quarterY);
  });

  test("leaves a frame at the pivot in place", () => {
    const turned = turnAbout({ position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, { x: 2, y: 0, z: 0 }, quarterY);
    assert.deepEqual(turned.position, { x: 2, y: 0, z: 0 });
  });
});
