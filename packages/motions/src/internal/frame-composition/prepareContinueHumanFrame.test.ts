import { AutoMovieEngineKinematics, AutoMovieEngineMotionSampling } from "@automovie/engine";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseRig,
} from "@automovie/interface";

import { prepareContinueHumanFrame } from "./prepareContinueHumanFrame";

test("keeps the displayed instant and samples its continued fits from either side", (): void => {
  const rig: IAutoMoviePoseRig = {
    skeleton: {
      id: "one-root",
      bones: [
        {
          bone: "hips",
          parent: null,
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          constraint: null,
        },
      ],
    },
  };
  const fits: IAutoMovieMotionHumanComposed.IFits = { leaf: [], carried: {} };
  for (const side of ["before", "after"] as const) {
    const seconds: number[] = [];
    const read: IAutoMovieMotionHumanComposed["leaf"] = (
      t: number,
      near?: IAutoMovieMotionHumanComposed.INear,
    ): IAutoMovieMotionHumanComposed.IShown => {
      seconds.push(t);
      if (near !== undefined) assert.equal(near.fits, fits);
      const elapsed: number = t - 1;
      return {
        fits,
        posture: {
          root: {
            x: near === undefined ? 3 : 20 + 2 * elapsed + 4 * elapsed ** 2,
            y: 0,
            z: 0,
          },
          yaw: 0,
          pitch: 0,
          roll: 0,
          joints: {},
          limbs: {},
        },
      };
    };
    const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
      (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => ({
      skeleton: rig.skeleton.id,
      root: {
        translation: posture.root,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [],
    });
    const sample: ReturnType<typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity> =
      AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
        AutoMovieEngineKinematics.preparePoseJointCodec(rig), 0.001, side,
      );
    const { state, samples }: ReturnType<ReturnType<typeof prepareContinueHumanFrame>> =
      prepareContinueHumanFrame(read, posed, side, sample)(1, 0.4);
    const sign: number = side === "before" ? -1 : 1;
    assert.deepEqual(seconds, [1, 1, 1 + sign * 0.001, 1 + sign * 0.002]);
    assert.equal(state.pose.root?.translation.x, 3);
    assert.equal(samples[0].root?.translation.x, 20);
    // The derivative of 20 + 2s + 4s² at the cut is 2 m/s.
    assert.ok(Math.abs(state.velocity.linear.x - 2) < 1e-9);
    assert.equal(state.velocity.linear.y, 0);
    assert.equal(state.velocity.linear.z, 0);
  }
});
