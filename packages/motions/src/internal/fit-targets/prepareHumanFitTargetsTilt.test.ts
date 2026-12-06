import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitTargetsTilt } from "./prepareHumanFitTargetsTilt";

const HALF: number = Math.SQRT1_2;

describe("prepareHumanFitTargetsTilt", () => {
  const tilt = prepareHumanFitTargetsTilt({
    bone: "rightHand",
    goal: { x: 0, y: 0, z: 0 },
    normal: { local: { x: 1, y: 0, z: 0 }, world: { x: 0, y: 2, z: 0 } },
  });

  test("is the rotation vector from the desired normal to the effector's", () => {
    // Unturned, the effector normal +x lies a quarter turn from +y about -z.
    const v = tilt({ x: 0, y: 0, z: 0, w: 1 });
    assert.ok(Math.abs(v.x) <= 1e-12 && Math.abs(v.y) <= 1e-12);
    assert.ok(Math.abs(v.z + Math.PI / 2) <= 1e-12);
  });

  test("is zero where the turned normal meets the desired one", () => {
    // A quarter turn about +z takes +x to +y.
    const v = tilt({ x: 0, y: 0, z: HALF, w: HALF });
    assert.ok(Math.hypot(v.x, v.y, v.z) <= 1e-12);
  });

  test("is a half turn about a transverse axis where the normals oppose", () => {
    const v = tilt({ x: 0, y: 0, z: -HALF, w: HALF });
    assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - Math.PI) <= 1e-9);
    assert.ok(Math.abs(v.y) <= 1e-9);
  });
});
