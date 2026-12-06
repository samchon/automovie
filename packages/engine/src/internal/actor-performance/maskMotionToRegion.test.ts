import type {
  AutoMovieHumanoidBone,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { maskMotionToRegion } from "./maskMotionToRegion";

const ROOT: IAutoMovieTransform = {
  translation: { x: 1, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const SMILE: IAutoMovieExpression = { preset: "happy", intensity: 1, blendshapes: null };

function joint(bone: AutoMovieHumanoidBone): IAutoMovieJointPose {
  return { bone, flexion: 10, abduction: null, twist: null };
}

function pose(bones: AutoMovieHumanoidBone[]): IAutoMoviePose {
  return { skeleton: "rig", root: ROOT, joints: bones.map(joint) };
}

function clip(poses: IAutoMoviePose[]): IAutoMovieMotion {
  return {
    id: "act",
    skeleton: "rig",
    duration: poses.length - 1,
    loop: "none",
    keyframes: poses.map((p: IAutoMoviePose, time: number): IAutoMovieKeyframe => ({
      time,
      pose: p,
      expression: SMILE,
      easing: "linear",
      bezier: null,
    })),
  };
}

const bonesOf = (k: IAutoMovieKeyframe): AutoMovieHumanoidBone[] =>
  k.pose.joints.map((j: IAutoMovieJointPose): AutoMovieHumanoidBone => j.bone);

describe("maskMotionToRegion", (): void => {
  test("keeps the region's bones and reports the rest sorted, with the root and the expression", (): void => {
    const source: IAutoMovieMotion = clip([
      pose(["leftUpperLeg", "leftUpperArm", "head"]),
      pose(["spine", "jaw"]),
    ]);
    const result = maskMotionToRegion(source, "upperBody", false, false);
    assert.deepEqual(result.motion.keyframes.map(bonesOf), [["leftUpperArm"], ["spine"]]);
    assert.deepEqual(result.bones, ["head", "jaw", "leftUpperLeg"]);
    assert.equal(result.root, true);
    assert.equal(result.expression, true);
    assert.equal(result.motion.keyframes[0]!.pose.root, null);
    assert.equal(result.motion.keyframes[0]!.expression, null);
    // A borrowed clip is copied, never edited.
    assert.notEqual(result.motion, source);
    assert.deepEqual(bonesOf(source.keyframes[0]!), ["leftUpperLeg", "leftUpperArm", "head"]);
    assert.equal(source.keyframes[0]!.pose.root, ROOT);
  });

  test("keeps the root when asked and reports no root loss", (): void => {
    const result = maskMotionToRegion(clip([pose(["hips"]), pose(["leftFoot"])]), "lowerBody", true, false);
    assert.equal(result.motion.keyframes[1]!.pose.root, ROOT);
    assert.equal(result.root, false);
    assert.deepEqual(result.bones, []);
  });

  test("lets only the face region keep the expression, and the face keeps no joint", (): void => {
    const result = maskMotionToRegion(clip([pose(["head"])]), "face", true, false);
    assert.equal(result.motion.keyframes[0]!.expression, SMILE);
    assert.equal(result.expression, false);
    assert.deepEqual(result.motion.keyframes.map(bonesOf), [[]]);
    assert.deepEqual(result.bones, ["head"]);
  });

  test("filters each pose shared by owned keys once and still gives every key its own joints", (): void => {
    let reads: number = 0;
    const counted: IAutoMovieJointPose = {
      get bone(): AutoMovieHumanoidBone {
        ++reads;
        return "leftHand";
      },
      flexion: 5,
      abduction: null,
      twist: null,
    };
    const shared: IAutoMoviePose = { skeleton: "rig", root: null, joints: [counted, joint("rightFoot")] };
    const owned: IAutoMovieMotion = clip([shared, shared, shared]);
    const keys: IAutoMovieKeyframe[] = [...owned.keyframes];
    const result = maskMotionToRegion(owned, "upperBody", true, true);
    assert.equal(reads, 1);
    assert.equal(result.motion, owned);
    assert.equal(result.motion.keyframes[2], keys[2]);
    assert.notEqual(result.motion.keyframes[0]!.pose.joints, result.motion.keyframes[1]!.pose.joints);
    assert.deepEqual(result.motion.keyframes.map((k: IAutoMovieKeyframe): number => k.pose.joints.length), [1, 1, 1]);
    assert.deepEqual(result.bones, ["rightFoot"]);
  });
});
