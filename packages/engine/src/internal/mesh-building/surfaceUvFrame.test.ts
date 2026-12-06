import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { surfaceUvFrame } from "./surfaceUvFrame";

const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, tolerance: number = 1e-15): boolean => Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance && Math.abs(a.z - b.z) <= tolerance;
const cross = (a: IAutoMovieVector3, b: IAutoMovieVector3) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

describe("surfaceUvFrame", () => {
  test("takes world up as V on an upright face and world X as U on a level one", () => {
    const wall = surfaceUvFrame({ x: 0, y: 0, z: 1 });
    assert.ok(near(wall.u, { x: 1, y: 0, z: 0 }) && near(wall.v, { x: 0, y: 1, z: 0 }));
    const floor = surfaceUvFrame({ x: 0, y: 1, z: 0 });
    assert.ok(near(floor.u, { x: 1, y: 0, z: 0 }) && near(floor.v, { x: 0, y: 0, z: -1 }));
    const ceiling = surfaceUvFrame({ x: 0, y: -1, z: 0 });
    assert.ok(near(ceiling.v, { x: 0, y: 0, z: 1 }));
  });

  test("returns an orthonormal pair with u x v equal to the normal on either side of the level limit", () => {
    for (const tilt of [0.3, 1 - 2e-6, 1 - 5e-7]) {
      const normal: IAutoMovieVector3 = { x: Math.sqrt(1 - tilt * tilt), y: tilt, z: 0 };
      const frame = surfaceUvFrame(normal);
      // The upright rule loses at most the residual up-component's relative precision.
      assert.ok(near(cross(frame.u, frame.v), normal, 1e-12));
    }
  });
});
