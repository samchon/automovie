import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareDisplacement } from "./warpPrepareDisplacement";

function yaw(degrees: number) {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

describe("warpPrepareDisplacement", () => {
  test("by default matches the target heading and moves onto its position", () => {
    const warp = warpPrepareDisplacement(undefined, undefined)(
      { position: { x: 1, y: 0, z: 0 }, rotation: yaw(10) },
      { position: { x: 4, y: 1, z: 2 }, rotation: yaw(40) },
    );
    assert.ok(Math.abs(warp.yaw - 30) < 1e-12);
    assert.deepEqual(warp.translation, { x: 3, y: 1, z: 2 });
  });
  test("turns the landing point about the pivot before translating", () => {
    const warp = warpPrepareDisplacement(undefined, { x: 0, y: 0, z: 0 })(
      { position: { x: 0, y: 0, z: 2 }, rotation: yaw(0) },
      { position: { x: 2, y: 0, z: 0 }, rotation: yaw(90) },
    );
    assert.ok(Math.abs(warp.yaw - 90) < 1e-12);
    assert.ok(Math.hypot(warp.translation.x, warp.translation.y, warp.translation.z) < 1e-12);
  });
  test("a zero rotation weight ignores the pivot and turns nothing", () => {
    const warp = warpPrepareDisplacement({ rotation: 0 }, { x: 0, y: 0, z: 0 })(
      { position: { x: 0, y: 0, z: 2 }, rotation: yaw(0) },
      { position: { x: 2, y: 0, z: 0 }, rotation: yaw(90) },
    );
    assert.equal(warp.yaw, 0);
    assert.deepEqual(warp.translation, { x: 2, y: 0, z: -2 });
  });
});
