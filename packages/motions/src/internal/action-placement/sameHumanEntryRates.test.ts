import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";
import { assert, describe, test } from "vitest";

import { sameHumanEntryRates } from "./sameHumanEntryRates";

function makeEntry(): IAutoMovieMotionHumanEntryState {
  const zero = () => ({ x: 0, y: 0, z: 0 });
  const identity = () => ({ x: 0, y: 0, z: 0, w: 1 });
  const foot = (): IAutoMovieMotionHumanEntryState.IFoot => ({
    ankle: zero(),
    rotation: identity(),
    planted: true,
    velocity: zero(),
    acceleration: zero(),
    spin: zero(),
  });
  return {
    time: 1,
    pose: {
      skeleton: "human",
      root: {
        translation: zero(),
        rotation: identity(),
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [
        { bone: "hips", flexion: 0, abduction: null, twist: null },
      ],
    },
    velocity: {
      linear: zero(),
      angular: zero(),
      joints: [[0, 0, 0]],
      spins: [zero()],
    },
    acceleration: zero(),
    posture: {
      root: zero(),
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    },
    feet: { left: foot(), right: foot() },
    supports: [],
    base: { kind: "standing" },
    holds: {},
    uses: {},
  };
}

describe("sameHumanEntryRates", () => {
  test("matches cloned entry states with bit-identical poses, velocities and foot rates", () => {
    const left: IAutoMovieMotionHumanEntryState = makeEntry();
    const right: IAutoMovieMotionHumanEntryState = makeEntry();
    assert.equal(sameHumanEntryRates(left, right), true);
  });

  test("detects differences in pose joints, pose velocity, root acceleration, and foot rates", () => {
    const base: IAutoMovieMotionHumanEntryState = makeEntry();

    const changedJoint: IAutoMovieMotionHumanEntryState = makeEntry();
    changedJoint.pose.joints[0] = {
      bone: "hips",
      flexion: 0.01,
      abduction: null,
      twist: null,
    };
    assert.equal(sameHumanEntryRates(base, changedJoint), false);

    const changedVelocity: IAutoMovieMotionHumanEntryState = makeEntry();
    changedVelocity.velocity.linear = { x: 0.001, y: 0, z: 0 };
    assert.equal(sameHumanEntryRates(base, changedVelocity), false);

    const changedAccel: IAutoMovieMotionHumanEntryState = makeEntry();
    changedAccel.acceleration = { x: 0, y: 0, z: -0.02 };
    assert.equal(sameHumanEntryRates(base, changedAccel), false);

    const changedFoot: IAutoMovieMotionHumanEntryState = makeEntry();
    changedFoot.feet.right.spin = { x: 0, y: 0.1, z: 0 };
    assert.equal(sameHumanEntryRates(base, changedFoot), false);
  });
});
