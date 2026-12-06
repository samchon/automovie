import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveHumanoidSurfacePoint } from "./prepareResolveHumanoidSurfacePoint";

const half: number = Math.SQRT1_2;

describe("prepareResolveHumanoidSurfacePoint", (): void => {
  test("places the rest point by the bone's world rotation, then its position", (): void => {
    const point = prepareResolveHumanoidSurfacePoint({
      bone: "chest",
      point: { x: 0.1, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    } as never)({ worldPosition: { x: 1, y: 2, z: 3 }, worldRotation: { x: 0, y: half, z: 0, w: half } });
    assert.ok(Math.abs(point.x - 1) <= 1e-15);
    assert.equal(point.y, 2);
    assert.ok(Math.abs(point.z - 2.9) <= 1e-15);
  });
});
