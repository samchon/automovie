import { AutoMovieEngineKinematics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { qclose } from "../../../../test/src/features/internal/qclose";

/** Rounding of one half-angle sine and cosine. */
const ROUNDING: number = 1e-12;

/** Sine and cosine of 45 degrees, the half of a quarter turn. */
const HALF_ROOT_TWO: number = Math.SQRT1_2;

export function test_engine_kinematics_joint_to_quaternion(): void {
  const compose = AutoMovieEngineKinematics.prepareJointToQuaternion();
  function pose(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): Parameters<typeof compose>[0] {
    return {
      flexion,
      abduction,
      twist,
    };
  }
  assert.ok(
    qclose(compose(pose(90, null, null)), { x: HALF_ROOT_TWO, y: 0, z: 0, w: HALF_ROOT_TWO }, ROUNDING),
    "flexion",
  );
  assert.ok(
    qclose(compose(pose(null, null, 90)), { x: 0, y: HALF_ROOT_TWO, z: 0, w: HALF_ROOT_TWO }, ROUNDING),
    "twist",
  );
  assert.ok(
    qclose(compose(pose(null, 90, null)), { x: 0, y: 0, z: HALF_ROOT_TWO, w: HALF_ROOT_TWO }, ROUNDING),
    "abduction",
  );
  assert.ok(
    qclose(compose(pose(null, null, null)), { x: 0, y: 0, z: 0, w: 1 }, ROUNDING),
    "the identity",
  );
  assert.ok(
    qclose(compose(pose(90, null, 90)), { x: 0.5, y: 0.5, z: -0.5, w: 0.5 }, ROUNDING),
    "twist composed onto flexion",
  );
  assert.ok(
    qclose(AutoMovieEngineKinematics.prepareJointToQuaternion({
    flexion: { x: 0, y: 2, z: 0 },
    abduction: { x: 0, y: 0, z: 3 },
    twist: { x: 4, y: 0, z: 0 },
})(pose(30, null, null)), { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) }, ROUNDING),
    "normalized custom axes",
  );
}
