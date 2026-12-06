import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionFrameSurfaceOffset } from "./prepareMotionFrameSurfaceOffset";

describe("prepareMotionFrameSurfaceOffset", () => {
  test("returns the same frame for no displacement", () => {
    const frame: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    assert.equal(prepareMotionFrameSurfaceOffset({ type: "offset", up: 0, out: 0 })(frame), frame);
  });

  test("moves up along world up projected into a wall and out along up × normal", () => {
    // A wall facing +Z: up stays +Y and out is +Y × +Z = +X.
    const wall: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    };
    const moved = prepareMotionFrameSurfaceOffset({ type: "offset", up: 2, out: 3 })(wall);
    assert.ok(Math.abs(moved.position.x - 3) < 1e-14 && Math.abs(moved.position.y - 2) < 1e-14 && Math.abs(moved.position.z) < 1e-14);
  });

  test("falls back to world forward on a level patch, where up has no tangent part", () => {
    // Up is +Z and out is +Z × +Y = -X.
    const floor: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const moved = prepareMotionFrameSurfaceOffset({ type: "offset", up: 1, out: 1 })(floor);
    assert.ok(Math.abs(moved.position.x + 1) < 1e-15 && Math.abs(moved.position.y) < 1e-15 && Math.abs(moved.position.z - 1) < 1e-15);
  });
});
