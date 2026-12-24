import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { resolveHumanoidSurfaceCentred } from "./resolveHumanoidSurfaceCentred";

describe("resolveHumanoidSurfaceCentred", (): void => {
  test("projects the point and the normal onto the median plane x = 0", (): void => {
    const frame = {
      bone: "chest",
      point: { x: 0.01, y: 1.3, z: 0.12 },
      normal: { x: -0.1, y: 0, z: 0.99 },
    } as never;
    const centred = resolveHumanoidSurfaceCentred(frame) as unknown as Record<string, unknown>;
    assert.equal(centred.bone, "chest");
    assert.deepEqual(centred.point, { x: 0, y: 1.3, z: 0.12 });
    assert.deepEqual(centred.normal, { x: 0, y: 0, z: 0.99 });
  });
});
