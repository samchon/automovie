import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { prepareJointToQuaternion } from "./prepareJointToQuaternion";

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-15;
const HALF: number = Math.SQRT1_2;

// The same orientation as q or -q.
function orientation(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  const sign: number = actual.x * expected.x + actual.y * expected.y + actual.z * expected.z + actual.w * expected.w < 0 ? -1 : 1;
  for (const axis of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(sign * actual[axis] - expected[axis]) <= 1e-12, axis);
}

describe("prepareJointToQuaternion", (): void => {
  test("composes zero angles as the identity", (): void => {
    const q = prepareJointToQuaternion()({ flexion: 0, abduction: 0, twist: 0 });
    assert.ok(close(q.x, 0) && close(q.y, 0) && close(q.z, 0) && close(Math.abs(q.w), 1));
  });

  test("turns pure flexion about the default flexion axis, +x", (): void => {
    const q = prepareJointToQuaternion()({ flexion: 90, abduction: 0, twist: 0 });
    assert.ok(close(q.x, Math.SQRT1_2) && close(q.y, 0) && close(q.z, 0) && close(q.w, Math.SQRT1_2));
  });

  test("turns pure flexion about an authored flexion axis", (): void => {
    const q = prepareJointToQuaternion({
      flexion: { x: 0, y: 0, z: 1 },
      abduction: { x: 1, y: 0, z: 0 },
      twist: { x: 0, y: 1, z: 0 },
    })({ flexion: 180, abduction: 0, twist: 0 });
    assert.ok(close(q.x, 0) && close(q.y, 0) && close(Math.abs(q.z), 1));
  });

  test("turns abduction about the default +z and twist about the default +y", (): void => {
    const compose = prepareJointToQuaternion();
    orientation(compose({ flexion: null, abduction: 90, twist: null }), { x: 0, y: 0, z: HALF, w: HALF });
    orientation(compose({ flexion: null, abduction: null, twist: 90 }), { x: 0, y: HALF, z: 0, w: HALF });
  });

  test("applies the default proximal twist outside flexion", (): void => {
    // Ry(90) Rx(90) = (0, s, 0, s)(s, 0, 0, s) = (1/2, 1/2, -1/2, 1/2).
    orientation(prepareJointToQuaternion()({ flexion: 90, abduction: null, twist: 90 }), { x: 0.5, y: 0.5, z: -0.5, w: 0.5 });
  });

  test("puts the humanoid shoulder at rest at 90 degrees of clinical abduction", (): void => {
    const compose = prepareJointToQuaternion(HUMANOID_JOINT_AXES.leftUpperArm, HUMANOID_REST_FRAMES.leftUpperArm);
    orientation(compose({ flexion: null, abduction: 90, twist: null }), { x: 0, y: 0, z: 0, w: 1 });
    orientation(compose({ flexion: null, abduction: 180, twist: null }), { x: 0, y: 0, z: HALF, w: HALF });
  });

  test("refuses a degenerate basis when prepared", (): void => {
    assert.throws((): unknown =>
      prepareJointToQuaternion({
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 1, y: 0, z: 0 },
        twist: { x: 0, y: 1, z: 0 },
      }),
    /jointToQuaternion axes/);
  });
});
