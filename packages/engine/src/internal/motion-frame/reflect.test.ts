import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reflect } from "./reflect";

const floor = { x: 0, y: 1, z: 0, w: 0 };

describe("reflect", () => {
  test("mirrors the position through the plane and keeps a proper rotation, diag(-1, -1, 1) = half turn about Z", () => {
    const mirrored: IAutoMovieRigidTransform = reflect(
      { position: { x: 1, y: 3, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      { x: 0, y: 1, z: 0 },
      floor,
    );
    assert.deepEqual(mirrored.position, { x: 1, y: -1, z: -2 });
    assert.ok(Math.abs(Math.abs(mirrored.rotation.z) - 1) < 1e-15);
    assert.ok(Math.abs(mirrored.rotation.x) + Math.abs(mirrored.rotation.y) + Math.abs(mirrored.rotation.w) < 1e-15);
  });

  test("returns the original frame when reflected twice", () => {
    const frame: IAutoMovieRigidTransform = { position: { x: 0.3, y: 2, z: 1 }, rotation: { x: 0.1, y: 0.7, z: -0.1, w: 0.7 } };
    const back: IAutoMovieRigidTransform = reflect(reflect(frame, { x: 0, y: 0.5, z: 0 }, floor), { x: 0, y: 0.5, z: 0 }, floor);
    assert.ok(Math.abs(back.position.y - 2) < 1e-15);
    const norm: number = Math.hypot(0.1, 0.7, -0.1, 0.7);
    const dot: number = (back.rotation.x * 0.1 + back.rotation.y * 0.7 - back.rotation.z * 0.1 + back.rotation.w * 0.7) / norm;
    assert.ok(Math.abs(Math.abs(dot) - 1) < 1e-15);
  });
});
