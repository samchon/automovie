import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { declareOwnedClamp } from "../joint-rom/declareOwnedClamp";
import { prepareClampJointRomValues } from "../joint-rom/prepareClampJointRomValues";
import { prepareAdmitPreparedJointInto } from "../kinematics/forward-kinematics/prepareAdmitPreparedJointInto";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import type { AutoMovieCoreMotionJointProjection } from "../../motion/AutoMovieCoreMotionJointProjection";
import { jointProjectionPrepare } from "./jointProjectionPrepare";

describe("jointProjectionPrepare", () => {
  const constraint: IAutoMovieJointConstraint = {
    flexion: { min: -40, max: 60 },
    abduction: { min: -25, max: 30 },
    abductionFlexed: { flexion: 60, max: 45 },
    twist: null,
  };
  const frame: IAutoMovieRestFrame = {
    flexion: { sign: -1, neutral: 10 },
    abduction: { sign: 1, neutral: -5 },
  };
  const clampValues = prepareClampJointRomValues("rightHand", constraint);
  const nativeClamp = declareOwnedClamp(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      clampValues(joint.flexion, joint.abduction, joint.twist, joint),
    constraint,
  );
  const foreignClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
    nativeClamp(joint);
  const composeInto = prepareAdmitPreparedJointInto({
    axes: DEFAULT_JOINT_AXES,
    basis: DEFAULT_JOINT_AXES,
    frame,
  });
  const scratch: Float64Array = new Float64Array(4);
  function composeAngles(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion {
    composeInto(scratch, 0, flexion, abduction, twist);
    return { x: scratch[0]!, y: scratch[1]!, z: scratch[2]!, w: scratch[3]! };
  }

  test("stationary angle screens preserve edges, corners and near-boundary ties", (): void => {
    const box: IAutoMovieJointConstraint = {
      flexion: { min: -40, max: 60 },
      abduction: { min: -25, max: 30 },
      twist: null,
    };
    const values: ReturnType<typeof prepareClampJointRomValues> =
      prepareClampJointRomValues("rightHand", box);
    const clamp: AutoMovieCoreMotionJointProjection.IProps["clamp"] = declareOwnedClamp(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        values(joint.flexion, joint.abduction, joint.twist, joint),
      box,
    );
    const props: AutoMovieCoreMotionJointProjection.IProps = {
      domain: { bone: "rightHand", constraint: box },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp,
    };
    const fast: ReturnType<typeof jointProjectionPrepare> = jointProjectionPrepare(props);
    // The forwarding clamp has no ownership declaration, so it must score
    // the general bilinear candidates without the native phase screens.
    const full: typeof fast = jointProjectionPrepare({
      ...props, clamp: (joint: IAutoMovieJointPose): IAutoMovieJointPose => clamp(joint),
    });
    for (const [flexion, abduction, twist] of [
      [-90, -65, 20], [-90, 65, 20], [90, -65, -20], [90, 65, -20],
      [-90, -5, 0], [90, -5, 0], [10, -65, 0], [10, 65, 0],
      [60 - 1e-12, 45, 0], [60 + 1e-12, 45, 0], [-70, -25 + 1e-12, 0],
      [-70, -25 - 1e-12, 0], [10, -5, 35], [10, -5, 90],
    ] as const) {
      const q: IAutoMovieQuaternion = composeAngles(flexion, abduction, twist);
      for (const target of [q, { x: -q.x, y: -q.y, z: -q.z, w: -q.w }]) {
        const expected: ReturnType<typeof full.withQuaternion> = full.withQuaternion(target);
        assert.deepEqual(fast(target), expected.joint);
        assert.deepEqual(fast.withQuaternion(target), expected);
      }
    }
  });

  test("native plain-box interior and boundary fast paths match foreign path bit-for-bit", () => {
    const fast = jointProjectionPrepare({
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp: nativeClamp,
    });
    const reference = jointProjectionPrepare({
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp: foreignClamp,
    });

    const targets: readonly IAutoMovieQuaternion[] = [
      // Interior target (exercises keeps fast path)
      composeAngles(15, -10, 0),
      // Boundary target (exercises fillMatrix + scoreScalar + trig cache)
      composeAngles(110, 70, 25),
      // Opposite boundary target (exercises cache reuse + abductionFlexed)
      composeAngles(-95, -60, -20),
      // Signed-zero target
      { x: -0, y: -0, z: -0, w: 1 },
      // Unnormalized target
      { x: 0.6, y: -0.8, z: 0.4, w: 1.2 },
    ];

    for (const target of targets) {
      const a = reference.withQuaternion(target);
      const b = fast.withQuaternion(target);
      assert.equal(b.joint.bone, a.joint.bone);
      assert.ok(Object.is(b.joint.flexion, a.joint.flexion));
      assert.ok(Object.is(b.joint.abduction, a.joint.abduction));
      assert.ok(Object.is(b.joint.twist, a.joint.twist));
      assert.ok(Object.is(b.quaternion.x, a.quaternion.x));
      assert.ok(Object.is(b.quaternion.y, a.quaternion.y));
      assert.ok(Object.is(b.quaternion.z, a.quaternion.z));
      assert.ok(Object.is(b.quaternion.w, a.quaternion.w));
      const bJointOnly = fast(target);
      assert.ok(Object.is(bJointOnly.flexion, a.joint.flexion));
      assert.ok(Object.is(bJointOnly.abduction, a.joint.abduction));
      assert.ok(Object.is(bJointOnly.twist, a.joint.twist));
      // Mutate returned objects to confirm zero state leakage across calls.
      b.joint.flexion = 999;
      b.quaternion.x = 888;
    }
  });

  test("dynamic getter switching native to foreign mid-query keeps exact receiver and isolation", () => {
    let firstRead: boolean = true;
    const retained: { input: IAutoMovieJointPose; flexion: number | null }[] = [];
    const wrapped: AutoMovieCoreMotionJointProjection.IProps["clamp"] = function (
      this: unknown,
      joint: IAutoMovieJointPose,
    ): IAutoMovieJointPose {
      assert.equal(this, props);
      retained.push({ input: joint, flexion: joint.flexion });
      return nativeClamp(joint);
    };
    const props: AutoMovieCoreMotionJointProjection.IProps = {
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      get clamp(): AutoMovieCoreMotionJointProjection.IProps["clamp"] {
        if (firstRead) {
          firstRead = false;
          return nativeClamp;
        }
        return wrapped;
      },
    };
    const projector = jointProjectionPrepare(props);
    const out = projector.withQuaternion(composeAngles(110, 70, 25));
    assert.ok(retained.length > 0);
    for (const entry of retained) {
      assert.ok(Object.is(entry.input.flexion, entry.flexion));
    }
    assert.ok(out.joint.flexion !== null && out.joint.flexion <= 60);
  });
});
