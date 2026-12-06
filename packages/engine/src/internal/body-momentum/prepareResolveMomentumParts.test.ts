import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveMomentumParts } from "./prepareResolveMomentumParts";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const segment = (bone: "hips" | "spine", mass: number) => ({
  bone,
  mass,
  point: { x: 0, y: 0.1, z: 0 },
  inertia: { x: 0, y: 0, z: 0 },
  axes: identity,
});

describe("prepareResolveMomentumParts", (): void => {
  test("poses one part per segment, in model order", (): void => {
    const bones = [];
    bones[0] = { bone: "hips" as const, localRotation: identity, worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: identity };
    bones[1] = { bone: "spine" as const, localRotation: identity, worldPosition: { x: 0, y: 1.2, z: 0 }, worldRotation: identity };
    const parts = prepareResolveMomentumParts({ mass: 3, segments: [segment("spine", 2), segment("hips", 1)] })(bones);
    assert.deepEqual(
      parts.map((p) => [p.mass, p.centerOfMass.y]),
      [
        [2, 1.3],
        [1, 1.1],
      ],
    );
  });
});
