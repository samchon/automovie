import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveCenterOfMassPoint } from "./prepareResolveCenterOfMassPoint";

const half: number = Math.SQRT1_2;

describe("prepareResolveCenterOfMassPoint", (): void => {
  test("places the rest-frame point by the bone's world rotation and position", (): void => {
    const point = prepareResolveCenterOfMassPoint({
      bone: "spine",
      mass: 1,
      point: { x: 1, y: 0, z: 0 },
      inertia: { x: 0, y: 0, z: 0 },
      axes: { x: 0, y: 0, z: 0, w: 1 },
    });
    // A quarter turn about +y carries +x to -z.
    const placed = point({
      bone: "spine",
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 2 },
      worldRotation: { x: 0, y: half, z: 0, w: half },
    });
    assert.ok(Math.abs(placed.x) <= 1e-15);
    assert.equal(placed.y, 1);
    assert.ok(Math.abs(placed.z - 1) <= 1e-15);
  });

  test("returns a fresh vector per read", (): void => {
    const point = prepareResolveCenterOfMassPoint({
      bone: "spine",
      mass: 1,
      point: { x: 0, y: 0.1, z: 0 },
      inertia: { x: 0, y: 0, z: 0 },
      axes: { x: 0, y: 0, z: 0, w: 1 },
    });
    const bone = {
      bone: "spine" as const,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const a = point(bone);
    const b = point(bone);
    assert.notEqual(a, b);
    assert.deepEqual(a, { x: 0, y: 1.1, z: 0 });
  });
});
