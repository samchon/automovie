import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";
import type {
  AutoMovieArkitChannel,
  AutoMovieSkinJoint,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMovieMotionSample,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareMorphTargetWeights } from "../skinning/prepareMorphTargetWeights";
import { HELPER_TEST_SKELETON } from "../test/helper-joints/HELPER_TEST_SKELETON";
import { prepareResolveExpressionJoints } from "./prepareResolveExpressionJoints";

const BINDINGS: IAutoMovieExpressionJoint[] = [
  { channel: "jawOpen", joint: "jaw", flexion: 24, abduction: 0, twist: 0 },
  { channel: "eyeBlinkLeft", joint: "leftUpperLid", flexion: 40, abduction: 0, twist: 0 },
  { channel: "eyeSquintLeft", joint: "leftUpperLid", flexion: 16, abduction: 0, twist: 0 },
  {
    channel: "tongueOut",
    joint: "tongueRoot",
    flexion: 0,
    abduction: 0,
    twist: 0,
    translation: { x: 0, y: 0, z: 0.006 },
  },
];

function sample(
  weights: Partial<Record<AutoMovieArkitChannel, number>>,
  joints: IAutoMovieJointPose[] = [],
): IAutoMovieMotionSample {
  return {
    pose: { skeleton: HELPER_TEST_SKELETON.id, root: null, joints },
    expression: {
      preset: "neutral",
      intensity: 0,
      blendshapes: Object.entries(weights).map(([channel, weight]) => ({
        channel: channel as AutoMovieArkitChannel,
        weight: weight!,
      })),
    },
  };
}

function angle(pose: IAutoMoviePose, joint: AutoMovieSkinJoint): number {
  const found: IAutoMovieJointPose | IAutoMovieHelperPose | undefined =
    pose.joints.find((j) => j.bone === joint) ??
    pose.helpers?.find((h) => h.bone === joint);
  return found?.flexion ?? 0;
}

function slide(pose: IAutoMoviePose, joint: AutoMovieSkinJoint): number {
  return pose.helpers?.find((h) => h.bone === joint)?.translation?.z ?? 0;
}

describe("prepareResolveExpressionJoints", (): void => {
  const resolve = prepareResolveExpressionJoints(HELPER_TEST_SKELETON, BINDINGS);

  test("moves each bound joint by its channel's weight times its motion, a weight over one read as one", (): void => {
    const pose: IAutoMoviePose = resolve(
      sample({ jawOpen: 0.5, eyeBlinkLeft: 0.25, tongueOut: 2 }),
    ).pose;
    nclose(angle(pose, "jaw"), 12, 1e-12);
    nclose(angle(pose, "leftUpperLid"), 10, 1e-12);
    nclose(slide(pose, "tongueRoot"), 0.006, 1e-15);
  });

  test("adds the channels on a joint to the pose's own angle and clamps the sum to the joint's range", (): void => {
    const pose: IAutoMoviePose = resolve(
      sample({ jawOpen: 1, eyeBlinkLeft: 1, eyeSquintLeft: 0.5 }, [
        { bone: "jaw", flexion: 10, abduction: null, twist: null },
      ]),
    ).pose;
    // 10 + 24 = 34 holds at the jaw's 30; 40 + 8 = 48 is inside the lid's 50.
    nclose(angle(pose, "jaw"), 30, 1e-12);
    nclose(angle(pose, "leftUpperLid"), 48, 1e-12);
    const full: IAutoMoviePose = resolve(
      sample({ eyeBlinkLeft: 1, eyeSquintLeft: 1 }),
    ).pose;
    // 40 + 16 = 56 holds at 50.
    nclose(angle(full, "leftUpperLid"), 50, 1e-12);
  });

  test("clamps a slide to the helper's slide range", (): void => {
    const far = prepareResolveExpressionJoints(HELPER_TEST_SKELETON, [
      { ...BINDINGS[3]!, translation: { x: 0, y: 0, z: 0.02 } },
    ]);
    nclose(slide(far(sample({ tongueOut: 1 })).pose, "tongueRoot"), 0.01, 1e-15);
  });

  test("returns the sample itself without an expression or a weighted bound channel, and keeps the expression", (): void => {
    const none: IAutoMovieMotionSample = { ...sample({}), expression: null };
    assert.equal(resolve(none), none);
    const idle: IAutoMovieMotionSample = sample({ mouthSmileLeft: 1 });
    assert.equal(resolve(idle), idle);
    const moved: IAutoMovieMotionSample = sample({ jawOpen: 1 });
    assert.equal(resolve(moved).expression, moved.expression);
  });

  test("gives a joint-driven corrective the same weight whether the pose or the channel turned the joint", (): void => {
    const weights = prepareMorphTargetWeights([
      {
        name: "lidFold",
        driver: {
          bone: "leftUpperLid",
          axis: "flexion",
          curve: { points: [{ source: 0, output: 0 }, { source: 40, output: 1 }] },
        },
      },
    ]);
    const posed: IAutoMoviePose = {
      skeleton: HELPER_TEST_SKELETON.id,
      root: null,
      joints: [],
      helpers: [{ bone: "leftUpperLid", flexion: 20, abduction: null, twist: null }],
    };
    const channeled: IAutoMoviePose = resolve(sample({ eyeBlinkLeft: 0.5 })).pose;
    nclose(weights(posed)[0]!, 0.5, 1e-12);
    nclose(weights(channeled)[0]!, 0.5, 1e-12);
  });
});
