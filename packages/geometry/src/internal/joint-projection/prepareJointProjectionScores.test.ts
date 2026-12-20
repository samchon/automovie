import { prepareClampJointRomValues } from "../joint-rom/prepareClampJointRomValues";
import { declareOwnedClamp } from "../joint-rom/declareOwnedClamp";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareJointProjectionScores } from "./prepareJointProjectionScores";
import { prepareJointRotationCoefficientDots } from "./prepareJointRotationCoefficientDots";

const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

// The twist turns the joint about +z.
function compose(joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion {
  const half: number = ((joint.twist ?? 0) * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

const REFERENCE: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: null, abduction: null, twist: 0 };
const PASS: IJointClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
const CLAMP: IJointProjectionClamp = { props: { clamp: PASS }, initial: PASS, nativeInitial: true, admit: (clamp, joint) => clamp(joint), reference: REFERENCE };

describe("prepareJointProjectionScores", () => {
  const score = prepareJointProjectionScores(["twist"], compose, undefined);

  test("keeps the candidate whose rotation best matches the local target", () => {
    const local: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });
    const best = score(local, REFERENCE, [30, 0, 60, 0, 90, 0], CLAMP, false) as IAutoMovieJointPose;
    assert.equal(best.twist, 60);
  });

  test("returns the chosen joint with a copy of its rotation when requested", () => {
    const local: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });
    const projection = score(local, REFERENCE, [60, 0], CLAMP, true);
    assert.ok("quaternion" in projection);
    assert.equal(projection.joint.twist, 60);
    assert.deepEqual(projection.quaternion, local);
  });

  test("prefers the candidate nearest the reference among equal scores", () => {
    // A full turn composes the antipodal quaternion, which scores the same as the identity.
    const best = score({ x: 0, y: 0, z: 0, w: 1 }, REFERENCE, [360, 0], CLAMP, false) as IAutoMovieJointPose;
    assert.equal(best, REFERENCE);
  });

  test("scores each admitted pose once", () => {
    let calls = 0;
    const counted = prepareJointProjectionScores(["twist"], (joint) => {
      ++calls;
      return compose(joint);
    }, undefined);
    counted({ x: 0, y: 0, z: 0, w: 1 }, REFERENCE, [30, 0, 30, 0, 0, 0], CLAMP, false);
    assert.equal(calls, 2);
  });

  test("inline basis trig-cached path and scoreScalar match reference composer bit-for-bit including -0", () => {
    const frame: IAutoMovieRestFrame = {
      flexion: { sign: -1, neutral: 10 },
      abduction: { sign: 1, neutral: -5 },
    };
    const constraint: IAutoMovieJointConstraint = {
      flexion: { min: -40, max: 50 },
      abduction: { min: -30, max: 35 },
      twist: null,
    };
    const clampValues = prepareClampJointRomValues("rightHand", constraint);
    const nativeClamp: IJointClamp = declareOwnedClamp(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        clampValues(joint.flexion, joint.abduction, joint.twist, joint),
      constraint,
    );
    const composeInto = prepareAdmitPreparedJointInto({
      axes: DEFAULT_JOINT_AXES,
      basis: DEFAULT_JOINT_AXES,
      frame,
    });
    const scratch: Float64Array = new Float64Array(4);
    const refCompose = (joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion => {
      composeInto(scratch, 0, joint.flexion, joint.abduction, joint.twist);
      return { x: scratch[0]!, y: scratch[1]!, z: scratch[2]!, w: scratch[3]! };
    };
    const baseline = prepareJointProjectionScores(["flexion", "abduction"], refCompose, frame);
    const fast = prepareJointProjectionScores(["flexion", "abduction"], refCompose, frame, composeInto, DEFAULT_JOINT_AXES);
    const reference: IAutoMovieJointPose = { bone: "rightHand", flexion: -0, abduction: 0, twist: 0 };
    const props = { clamp: nativeClamp };
    const clampRecord: IJointProjectionClamp = {
      props,
      initial: nativeClamp,
      nativeInitial: true,
      admit: (c, j) => c(j),
      reference,
    };
    const pairs: readonly number[] = [
      -0, 0, 50, -25, -40, 40, -40, -25, 50, 40, 12.5, -25, -40, 0, 50, 0, 18.25, -7.75,
    ];
    const dots = prepareJointRotationCoefficientDots({
      basis: DEFAULT_JOINT_AXES,
      frame,
      immobile: ["twist"],
      mobile: ["flexion", "abduction"],
      fixed: { bone: "rightHand", flexion: -40, abduction: -30, twist: 0 },
      order: ["abduction", "flexion", "twist"],
    });
    const dotBuf: Float64Array = new Float64Array(4);
    for (const target of [
      refCompose({ flexion: 32, abduction: -18, twist: 0 }),
      refCompose({ flexion: -40, abduction: 35, twist: 0 }),
      refCompose({ flexion: -0, abduction: -0, twist: 0 }),
    ]) {
      const a = baseline(target, reference, pairs, clampRecord, true);
      const b = fast(target, reference, pairs, clampRecord, true);
      const c = fast.scoreScalar!(
        target.x,
        target.y,
        target.z,
        target.w,
        reference.bone,
        reference.flexion,
        reference.abduction,
        reference.twist,
        pairs,
        props,
        nativeClamp,
        true,
      );
      dots.fillMatrix(
        reference.flexion,
        reference.abduction,
        reference.twist,
        target.x,
        target.y,
        target.z,
        target.w,
        dotBuf,
      );
      const d = fast.scoreScalar!(
        target.x,
        target.y,
        target.z,
        target.w,
        reference.bone,
        reference.flexion,
        reference.abduction,
        reference.twist,
        pairs,
        props,
        nativeClamp,
        true,
        dotBuf[0]!,
        dotBuf[1]!,
        dotBuf[2]!,
        dotBuf[3]!,
        (reference.flexion! - frame.flexion!.neutral) / frame.flexion!.sign,
        (reference.abduction! - frame.abduction!.neutral) / frame.abduction!.sign,
      );
      assert.ok("quaternion" in a && "quaternion" in b && "quaternion" in c && "quaternion" in d);
      for (const actual of [b, c, d]) {
        assert.equal(actual.joint.bone, a.joint.bone);
        assert.ok(Object.is(actual.joint.flexion, a.joint.flexion));
        assert.ok(Object.is(actual.joint.abduction, a.joint.abduction));
        assert.ok(Object.is(actual.joint.twist, a.joint.twist));
        assert.ok(Object.is(actual.quaternion.x, a.quaternion.x));
        assert.ok(Object.is(actual.quaternion.y, a.quaternion.y));
        assert.ok(Object.is(actual.quaternion.z, a.quaternion.z));
        assert.ok(Object.is(actual.quaternion.w, a.quaternion.w));
      }
    }
  });

  test("handles mid-loop getter switch from native to foreign clamp and re-entrancy without state leakage", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: null,
      abduction: null,
      twist: { min: -90, max: 90 },
    };
    const nativeClamp: IJointClamp = declareOwnedClamp(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion === null ? null : 0,
        abduction: joint.abduction === null ? null : 0,
        twist: joint.twist === null ? null : Math.max(-90, Math.min(90, joint.twist)),
      }),
      constraint,
    );
    const composeInto = prepareAdmitPreparedJointInto({
      axes: DEFAULT_JOINT_AXES,
      basis: DEFAULT_JOINT_AXES,
      frame: undefined,
    });
    const scorer = prepareJointProjectionScores(["twist"], compose, undefined, composeInto, DEFAULT_JOINT_AXES);
    let reads: number = 0;
    let foreignCalls: number = 0;
    const retained: IAutoMovieJointPose[] = [];
    const foreignClamp: IJointClamp = function (this: unknown, joint: IAutoMovieJointPose): IAutoMovieJointPose {
      assert.equal(this, props);
      ++foreignCalls;
      retained.push(joint);
      // Re-enter the same scorer during a foreign clamp call.
      if (foreignCalls === 1) {
        const nestedProps: { clamp: IJointClamp } = { clamp: nativeClamp };
        const nested = scorer.scoreScalar!(0, 0, 0, 1, "leftLowerArm", null, null, 0, [45, 0], nestedProps, nativeClamp, false) as IAutoMovieJointPose;
        assert.equal(nested.twist, 0);
      }
      return nativeClamp(joint);
    };
    const props: { readonly clamp: IJointClamp } = {
      get clamp(): IJointClamp {
        ++reads;
        return reads === 1 ? nativeClamp : foreignClamp;
      },
    };
    const target: IAutoMovieQuaternion = { x: 0, y: Math.sin((60 * Math.PI) / 360), z: 0, w: Math.cos((60 * Math.PI) / 360) };
    const winner = scorer.scoreScalar!(
      target.x,
      target.y,
      target.z,
      target.w,
      "leftLowerArm",
      null,
      null,
      0,
      [30, 0, 60, 0, 90, 0],
      props,
      nativeClamp,
      false,
    ) as IAutoMovieJointPose;
    // Getter must be read exactly once per candidate pair (3 pairs -> 3 reads).
    assert.equal(reads, 3);
    assert.equal(foreignCalls, 2);
    assert.equal(winner.twist, 60);
    assert.equal(retained[0]!.twist, 60);
    assert.equal(retained[1]!.twist, 90);
  });

  test("distinguishes -0 from +0 during candidate deduplication", () => {
    let calls = 0;
    const counted = prepareJointProjectionScores(["twist"], (joint) => {
      ++calls;
      return compose(joint);
    }, undefined);
    counted({ x: 0, y: 0, z: 0, w: 1 }, REFERENCE, [0, 0, -0, 0, -0, 0], CLAMP, false);
    // Reference has +0; -0 is a distinct Object.is candidate scored once.
    assert.equal(calls, 2);
  });
});
