import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

const HALF: number = Math.SQRT1_2;

function near(actual: { x: number; y: number; z: number }, x: number, y: number, z: number): void {
  assert.ok(
    Math.abs(actual.x - x) <= 1e-12 && Math.abs(actual.y - y) <= 1e-12 && Math.abs(actual.z - z) <= 1e-12,
    JSON.stringify(actual),
  );
}

describe("samplePoseVelocityRotationVector", () => {
  test("is the axis times the angle in radians", () => {
    near(samplePoseVelocityRotationVector({ x: 0, y: 0, z: HALF, w: HALF }), 0, 0, Math.PI / 2);
    near(samplePoseVelocityRotationVector({ x: 0, y: 0, z: 0, w: 1 }), 0, 0, 0);
    // cos 60° about +X: a third of a half turn.
    near(samplePoseVelocityRotationVector({ x: 0.5, y: 0, z: 0, w: Math.sqrt(3) / 2 }), Math.PI / 3, 0, 0);
  });

  test("takes the shorter of the two equivalent rotations", () => {
    near(samplePoseVelocityRotationVector({ x: 0, y: -HALF, z: 0, w: -HALF }), 0, Math.PI / 2, 0);
  });

  test("uses the small-angle limit 2 q.xyz below the sine floor", () => {
    assert.deepEqual(samplePoseVelocityRotationVector({ x: 1e-13, y: 0, z: -2e-13, w: -1 }), {
      x: -2e-13,
      y: -0,
      z: 4e-13,
    });
  });
});
