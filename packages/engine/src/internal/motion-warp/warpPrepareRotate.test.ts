import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareRotate } from "./warpPrepareRotate";

describe("warpPrepareRotate", () => {
  test("pre-multiplies a yaw about +Y scaled by the weight", () => {
    const rotate = warpPrepareRotate({ translation: { x: 0, y: 0, z: 0 }, yaw: 90 });
    const q = rotate({ x: 0, y: 0, z: 0, w: 1 }, 0.5);
    const half: number = Math.PI / 8;
    assert.ok(Math.abs(q.y - Math.sin(half)) < 1e-12 && Math.abs(q.w - Math.cos(half)) < 1e-12);
    assert.ok(Math.abs(q.x) < 1e-12 && Math.abs(q.z) < 1e-12);
  });
  test("composes with the live rotation and stays unit length", () => {
    const rotate = warpPrepareRotate({ translation: { x: 0, y: 0, z: 0 }, yaw: 60 });
    const s: number = Math.sin(Math.PI / 6);
    const c: number = Math.cos(Math.PI / 6);
    const q = rotate({ x: 0, y: s, z: 0, w: c }, 1);
    assert.ok(Math.abs(q.y - Math.sin(Math.PI / 3)) < 1e-12);
    assert.ok(Math.abs(q.w - Math.cos(Math.PI / 3)) < 1e-12);
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-15);
  });
});
