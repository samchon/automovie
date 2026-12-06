import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localPosition } from "./localPosition";

const half: number = Math.SQRT1_2;

describe("localPosition", (): void => {
  test("translates by the origin and rotates by the inverse orientation", (): void => {
    // The inverse of a +90° yaw is a -90° yaw about Y: world +X maps to local +Z.
    const p = localPosition({ x: 2, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: -half, z: 0, w: half });
    assert.ok(Math.abs(p.x) < 1e-15 && Math.abs(p.y) < 1e-15 && Math.abs(p.z - 1) < 1e-15, JSON.stringify(p));
  });

  test("is a pure translation under the identity", (): void => {
    assert.deepEqual(
      localPosition({ x: 3, y: -2, z: 5 }, { x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 0, w: 1 }),
      { x: 2, y: -3, z: 4 },
    );
  });
});
