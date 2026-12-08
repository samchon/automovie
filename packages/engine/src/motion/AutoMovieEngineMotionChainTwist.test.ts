import { nclose, qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieSwivelNear,
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionChainTwist,
  AutoMovieEngineMotionPlanting,
} from "../index";

/** A model-space Z turn and translation along its axis in metres. */
function transform(turn: number, z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: wristRotation(turn, 0),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** Hamilton product of a Z turn and X flexion, both in degrees. */
function wristRotation(turn: number, flexion: number): IAutoMovieQuaternion {
  const s: number = Math.sin((turn * Math.PI) / 360);
  const c: number = Math.cos((turn * Math.PI) / 360);
  const x: number = Math.sin((flexion * Math.PI) / 360);
  const w: number = Math.cos((flexion * Math.PI) / 360);
  return { x: c * x, y: s * x, z: s * w, w: c * w };
}

describe("AutoMovieEngineMotionChainTwist.prepareSplit", (): void => {
  /**
   * The distal split binds its rig and reads the intermediate rotation of each pose.
   *
   * Scenarios:
   *
   * 1. A 30-degree parent frame and a 20-degree combined rest leave
   *    30 degrees of twist to share between the mid and intermediate bones.
   *    Intermediate turns of 25 and -35 degrees demand 5 and 65 degrees
   *    from the mid joint. The latter clamps at 50 degrees and leaves a
   *    15-degree wrist residual. Replay the first pose after the second.
   * 2. A prepared chain gives the same 5-degree result on its bound frame.
   *    A prescribed 65-degree twist is clamped to 50 with no paired query.
   * 3. A proximal mid joint returns the original pose unchanged.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the placed frame, exact twist limit, replay, and prescribed outcome.
   * @evidence contracts/development/testing.md#behavioral-verification Exercises both public split readers and observes one fixed ROM field across repeated pose reads.
   * @evidence contracts/development/testing.md#independent-expectations Adds coaxial turns before the wrist and evaluates its local target by the scalar Hamilton product.
   */
  test("the distal split binds its rig and reads the intermediate rotation of each pose", (): void => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
    };
    const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {
      rightUpperArm: axes,
      rightLowerArm: { ...axes, twistPlacement: "distal" },
      spine: axes,
      rightHand: axes,
    };
    const wrist: IAutoMovieJointConstraint = {
      flexion: { min: -60, max: 60 },
      abduction: null,
      twist: null,
    };
    let wristConstraintReads: number = 0;
    const skeleton: IAutoMovieSkeleton = {
      id: "placed-twist",
      bones: [
        {
          bone: "rightUpperArm",
          parent: null,
          rest: transform(0, 0),
          constraint: null,
        },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: transform(10, 1),
          constraint: {
            flexion: { min: -60, max: 60 },
            abduction: null,
            twist: { min: -50, max: 50 },
          },
        },
        {
          bone: "spine",
          parent: "rightLowerArm",
          rest: transform(12, 1),
          constraint: null,
        },
        {
          bone: "rightHand",
          parent: "spine",
          rest: transform(8, 1),
          get constraint(): IAutoMovieJointConstraint {
            ++wristConstraintReads;
            return wrist;
          },
        },
      ],
    };
    const source: AutoMovieEngineMotionChainTwist.ISource &
      Pick<IAutoMovieFitChainToTargetProps, "jointAxes"> = {
        skeleton,
        jointAxes,
        chain: {
          upper: "rightUpperArm",
          lower: "rightLowerArm",
          effector: "rightHand",
        },
        topology: AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
      };
    const first: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: transform(15, 0),
      joints: [
        { bone: "rightUpperArm", flexion: 0, abduction: 0, twist: 5 },
        { bone: "rightLowerArm", flexion: 0, abduction: 0, twist: 10 },
        { bone: "spine", flexion: 0, abduction: 0, twist: 25 },
        { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
      ],
    };
    const second: IAutoMoviePose = {
      ...first,
      joints: first.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
          joint.bone === "spine" ? { ...joint, twist: -35 } : joint,
      ),
    };
    const target: IAutoMovieQuaternion = wristRotation(80, 20);
    const read = AutoMovieEngineMotionChainTwist.prepareWithProjection(
      source,
      jointAxes,
    );
    const split = AutoMovieEngineMotionChainTwist.prepareSplit(source, jointAxes);
    const fixedReads: number = wristConstraintReads;
    for (const [pose, twist, residual] of [
      [first, 5, 0],
      [second, 50, 15],
      [first, 5, 0],
    ] as const) {
      const result: AutoMovieEngineMotionChainTwist.IResult = read(pose, target);
      assert.ok(nclose(result.pose.joints.at(-1)!.twist!, twist, 1e-9) &&
          nclose(split(pose, target).joints.at(-1)!.twist!, twist, 1e-9) &&
          result.projection !== undefined &&
          qclose(result.projection.local, wristRotation(residual, 20), 1e-12) &&
          qclose(result.projection.quaternion, wristRotation(0, 20), 1e-12), "split readers keep the live intermediate frame and the fixed wrist domain");
    }
    assert.ok(fixedReads > 0 && wristConstraintReads === fixedReads, "pose reads do not read the fixed wrist constraint");
    const prepared: IAutoMoviePreparedChainPlant =
      AutoMovieEngineMotionPlanting.prepareChainPlant(source)(first)!;
    const readPrepared = AutoMovieEngineMotionChainTwist.prepareWithProjection(
      source,
      jointAxes,
      prepared,
    );
    assert.ok(nclose(readPrepared(first, target).pose.joints.at(-1)!.twist!, 5, 1e-9), "the prepared chain uses the same bound intermediate frame");
    const near: IAutoMovieSwivelNear = {
      branch: 0,
      swivel: 0,
      twist: 65,
      tolerance: 0.01,
      prescribed: true,
    };
    const prescribed: AutoMovieEngineMotionChainTwist.IResult = readPrepared(
      first,
      target,
      near,
    );
    assert.ok(prescribed.pose.joints.at(-1)!.twist === 50 &&
        prescribed.projection === undefined, "a prescribed twist is clamped without an effector query");
    const proximal = AutoMovieEngineMotionChainTwist.prepareWithProjection(
      source,
      { ...jointAxes, rightLowerArm: axes },
    )(first, target);
    assert.ok(proximal.pose === first && proximal.projection === undefined, "a proximal joint leaves pose ownership with the caller");
  });
});
