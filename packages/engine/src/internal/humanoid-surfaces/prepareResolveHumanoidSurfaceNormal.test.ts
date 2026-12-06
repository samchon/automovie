import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveHumanoidSurfaceNormal } from "./prepareResolveHumanoidSurfaceNormal";

const half: number = Math.SQRT1_2;

describe("prepareResolveHumanoidSurfaceNormal", (): void => {
  test("turns the rest normal by the bone's world rotation only", (): void => {
    const normal = prepareResolveHumanoidSurfaceNormal({ normal: { x: 1, y: 0, z: 0 } })({
      worldRotation: { x: 0, y: half, z: 0, w: half },
    });
    assert.ok(Math.abs(normal.x) <= 1e-15);
    assert.ok(Math.abs(normal.y) <= 1e-15);
    assert.ok(Math.abs(normal.z + 1) <= 1e-15);
  });
});
