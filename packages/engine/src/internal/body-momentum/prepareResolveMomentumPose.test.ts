import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveMomentumPose } from "./prepareResolveMomentumPose";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const segment = (bone: "hips" | "spine", mass: number) => ({
  bone,
  mass,
  point: { x: 0, y: 0, z: 0 },
  inertia: { x: 0, y: 0, z: 0 },
  axes: IDENTITY,
});

describe("prepareResolveMomentumPose", (): void => {
  test("poses every part and reads their mass-weighted centre", (): void => {
    const bones = [];
    bones[0] = { bone: "hips" as const, localRotation: IDENTITY, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: IDENTITY };
    bones[1] = { bone: "spine" as const, localRotation: IDENTITY, worldPosition: { x: 0, y: 4, z: 0 }, worldRotation: IDENTITY };
    const body = prepareResolveMomentumPose({ mass: 4, segments: [segment("hips", 3), segment("spine", 1)] })(bones);
    assert.equal(body.parts.length, 2);
    // (3 * 0 + 1 * 4) / 4 = 1.
    assert.ok(Math.abs(body.centre.y - 1) <= 1e-15);
  });
});
