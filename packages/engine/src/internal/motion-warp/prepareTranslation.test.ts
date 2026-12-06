import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTranslation } from "./prepareTranslation";

function yaw(degrees: number) {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

describe("prepareTranslation", () => {
  const point = { x: 1, y: 2, z: 3 };
  test("without weights moves the point onto the target position", () => {
    const target = { position: { x: 4, y: 0, z: -1 }, rotation: yaw(37) };
    assert.deepEqual(prepareTranslation(undefined)(point, target), { x: 3, y: -2, z: -4 });
  });
  test("uniform weights scale the whole translation", () => {
    const target = { position: { x: 5, y: 6, z: 7 }, rotation: yaw(0) };
    assert.deepEqual(prepareTranslation({ x: 0.5, y: 0.5, z: 0.5 })(point, target), { x: 2, y: 2, z: 2 });
  });
  test("per-axis weights apply in the target's frame", () => {
    const target = { position: { x: 1, y: 2, z: 5 }, rotation: yaw(90) };
    // The world translation (0, 0, 2) lies along the target's local -x after a
    // 90° yaw, so the x weight keeps all of it and the z weight none of it.
    const moved = prepareTranslation({ x: 1, y: 1, z: 0 })(point, target);
    assert.ok(Math.abs(moved.x) < 1e-12);
    assert.ok(Math.abs(moved.y) < 1e-12);
    assert.ok(Math.abs(moved.z - 2) < 1e-12);
    const kept = prepareTranslation({ x: 0, y: 1, z: 1 })(point, target);
    assert.ok(Math.abs(kept.x) < 1e-12 && Math.abs(kept.z) < 1e-12);
  });
});
