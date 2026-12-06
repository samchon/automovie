import type { IAutoMoviePose, IAutoMoviePoseJointCodec, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSamplePoseVelocity } from "./prepareSamplePoseVelocity";

/** A rig whose joints turn about +X by their flexion, in degrees. */
const CODEC: IAutoMoviePoseJointCodec.ICodec = {
  rotation: (_bone, [flexion]): IAutoMovieQuaternion => {
    const half: number = (flexion * Math.PI) / 360;
    return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
  },
  angles: (_bone, q) => [(360 / Math.PI) * Math.atan2(q.x, q.w), 0, 0],
  ball: () => true,
};

/** Neck flexion 30 t^2 degrees; the root slides 2 m/s along x and yaws 1 rad/s. */
function sample(t: number): IAutoMoviePose {
  return {
    skeleton: "human",
    root: {
      translation: { x: 2 * t, y: 0, z: 0 },
      rotation: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) },
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [{ bone: "neck", flexion: 30 * t * t, abduction: 0, twist: 0 }],
  };
}

describe("prepareSamplePoseVelocity", () => {
  test("differences a quadratic exactly on either side or across the instant", () => {
    // Every three-point difference is exact for a quadratic: d/dt 30 t^2 = 60 at 1.
    for (const side of ["both", "after", "before"] as const) {
      const state = prepareSamplePoseVelocity(CODEC, 0.25, side)(sample, 1);
      const neck = state.velocity.joints.find((rate) => rate !== undefined)!;
      assert.deepEqual(neck, [60, 0, 0], side);
      assert.ok(Math.abs(state.velocity.linear.x - 2) <= 1e-12, side);
      assert.ok(Math.abs(state.velocity.angular.y - 1) <= 1e-9, `${side}: ${state.velocity.angular.y}`);
    }
  });

  test("reads the spin of a ball joint in radians per second", () => {
    // Across 0.75 to 1.25 s the neck turns 30° about +X in 0.5 s.
    const state = prepareSamplePoseVelocity(CODEC, 0.25)(sample, 1);
    const spin = state.velocity.spins.find((rate) => rate !== undefined)!;
    assert.ok(Math.abs(spin.x - Math.PI / 3) <= 1e-12 && Math.abs(spin.y) <= 1e-12);
  });

  test("returns the sampled pose and takes the rate from the continued fit", () => {
    const held: IAutoMoviePose = { ...sample(0), joints: [] };
    const state = prepareSamplePoseVelocity(CODEC, 0.25)(() => held, 1, sample);
    assert.equal(state.pose, held);
    assert.ok(Math.abs(state.velocity.linear.x - 2) <= 1e-12);
  });

  test("refuses a step that is not positive", () => {
    assert.throws(() => prepareSamplePoseVelocity(CODEC, 0), { message: "A velocity step is positive" });
  });
});
