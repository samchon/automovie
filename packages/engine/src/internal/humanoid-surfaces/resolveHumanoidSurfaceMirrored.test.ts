import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanoidSurfaceMirrored } from "./resolveHumanoidSurfaceMirrored";

describe("resolveHumanoidSurfaceMirrored", (): void => {
  test("moves a sided frame to the other side's bone and reflects it through x = 0", (): void => {
    const mirrored = resolveHumanoidSurfaceMirrored({
      bone: "leftHand",
      point: { x: 0.02, y: -0.05, z: 0.01 },
      normal: { x: 1, y: 0, z: 0 },
      forward: { x: -0.5, y: 0.5, z: 0 },
    } as never) as unknown as Record<string, unknown>;
    assert.equal(mirrored.bone, "rightHand");
    assert.deepEqual(mirrored.point, { x: -0.02, y: -0.05, z: 0.01 });
    assert.deepEqual(mirrored.normal, { x: -1, y: 0, z: 0 });
    assert.deepEqual(mirrored.forward, { x: 0.5, y: 0.5, z: 0 });
  });

  test("moves a right frame left and keeps a median bone", (): void => {
    const right = resolveHumanoidSurfaceMirrored({
      bone: "rightFoot",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: -1, z: 0 },
    } as never) as unknown as Record<string, unknown>;
    assert.equal(right.bone, "leftFoot");
    assert.equal("forward" in right, false);
    const median = resolveHumanoidSurfaceMirrored({
      bone: "chest",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    } as never) as unknown as Record<string, unknown>;
    assert.equal(median.bone, "chest");
  });
});
