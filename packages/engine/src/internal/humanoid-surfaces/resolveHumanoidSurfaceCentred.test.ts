import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanoidSurfaceCentred } from "./resolveHumanoidSurfaceCentred";

describe("resolveHumanoidSurfaceCentred", (): void => {
  test("projects the point, normal and forward onto the median plane x = 0", (): void => {
    const frame = {
      bone: "chest",
      point: { x: 0.01, y: 1.3, z: 0.12 },
      normal: { x: -0.1, y: 0, z: 0.99 },
      forward: { x: 0.2, y: 0.5, z: 0 },
    } as never;
    const centred = resolveHumanoidSurfaceCentred(frame) as unknown as Record<string, unknown>;
    assert.equal(centred.bone, "chest");
    assert.deepEqual(centred.point, { x: 0, y: 1.3, z: 0.12 });
    assert.deepEqual(centred.normal, { x: 0, y: 0, z: 0.99 });
    assert.deepEqual(centred.forward, { x: 0, y: 0.5, z: 0 });
  });

  test("adds no forward to a frame without one", (): void => {
    const centred = resolveHumanoidSurfaceCentred({
      bone: "chest",
      point: { x: 1, y: 2, z: 3 },
      normal: { x: 1, y: 0, z: 0 },
    } as never) as unknown as Record<string, unknown>;
    assert.equal("forward" in centred, false);
  });
});
