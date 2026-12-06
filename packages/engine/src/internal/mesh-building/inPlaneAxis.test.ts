import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inPlaneAxis } from "./inPlaneAxis";

const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean => Math.abs(a.x - b.x) <= 1e-15 && Math.abs(a.y - b.y) <= 1e-15 && Math.abs(a.z - b.z) <= 1e-15;

describe("inPlaneAxis", () => {
  test("projects an axis into the plane and renormalizes it", () => {
    assert.ok(near(inPlaneAxis({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }));
    const h: number = Math.SQRT1_2;
    // up - n (n . up) = (0, 1/2, -1/2), renormalized.
    assert.ok(near(inPlaneAxis({ x: 0, y: 1, z: 0 }, { x: 0, y: h, z: h }), { x: 0, y: h, z: -h }));
  });
});
