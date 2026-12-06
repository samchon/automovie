import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionFrameSurfaceNearest } from "./prepareMotionFrameSurfaceNearest";

const flat: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("prepareMotionFrameSurfaceNearest", () => {
  test("clamps the tangent foot of a far point to the disc's rim: (3, 5, 4) -> 1/5 of (3, 0, 4)", () => {
    const placed = prepareMotionFrameSurfaceNearest(1)(flat, { x: 3, y: 5, z: 4 });
    assert.ok(Math.abs(placed.position.x - 0.6) < 1e-15 && Math.abs(placed.position.z - 0.8) < 1e-15);
    assert.equal(placed.position.y, 0);
    assert.equal(placed.rotation, flat.rotation);
  });

  test("reaches the foot itself inside the disc", () => {
    const placed = prepareMotionFrameSurfaceNearest(1)(flat, { x: 0.3, y: 9, z: 0.4 });
    assert.deepEqual(placed.position, { x: 0.3, y: 0, z: 0.4 });
  });

  test("refuses a negative radius", () => {
    assert.throws(() => prepareMotionFrameSurfaceNearest(-0.1), RangeError);
  });
});
