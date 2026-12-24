import { nclose } from "@automovie/config";
import type {
  IAutoMovieBone,
  IAutoMovieExpression,
  IAutoMovieMotionSample,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_TURN } from "../eye-rig/HUMAN_EYE_TURN";
import { HUMAN_GAZE_JOINTS } from "../eye-rig/HUMAN_GAZE_JOINTS";
import { prepareHumanExpression } from "./prepareHumanExpression";

function weigh(expression: IAutoMovieExpression, channel: string): ReadonlyMap<string, number> {
  return prepareHumanExpression({ id: "face", bones: [] }, {
    expressionJoints: channel === "" ? [] : [{ channel, joint: "none", flexion: 0, abduction: 0, twist: 0 }],
  })({ pose: { skeleton: "face", root: null, joints: [] }, expression }).weights;
}

test("an expression adds to the one it takes over from, under the listed channels", (): void => {
  const weights: ReadonlyMap<string, number> = weigh({
    preset: "sad", intensity: 0.5, leaving: { preset: "surprised", intensity: 0.5 },
    blendshapes: [{ channel: "jawOpen", weight: 0.1 }],
  }, "");
  assert.ok(nclose(weights.get("browInnerUp")!, 0.5 * 0.45 + 0.5, 1e-15));
  assert.equal(weights.get("jawOpen"), 0.1);
});

test("a channel that the face lacks plays on its neighbours over what they show", (): void => {
  const face: IAutoMovieExpression = { preset: "neutral", intensity: 1, blendshapes: [
    { channel: "browInnerUpLeft", weight: 0.8 },
    { channel: "neckTensionLeft", weight: 1 },
    { channel: "browInnerUp", weight: 0.2 },
  ] };
  assert.deepEqual([...weigh(face, "")].map(([name]) => name), ["browInnerUp"]);
  assert.ok(nclose(weigh(face, "").get("browInnerUp")!, 0.6, 1e-15));
  assert.equal(weigh(face, "browInnerUpLeft").get("browInnerUpLeft"), 0.8);
  assert.equal(weigh(face, "browInnerUpLeft").get("browInnerUp"), 0.2);
});

test("a channel yields the same share to skin and pose, a face shows the tongue it has, and the gaze turns the eyes", (): void => {
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const bones: IAutoMovieBone[] = [
    { bone: "head", parent: null, rest, constraint: null },
    { bone: "jaw", parent: "head", rest, constraint: {
      flexion: { min: 0, max: 20 }, twist: null, abduction: null,
    } },
    { bone: "leftEye", parent: "head", rest, constraint: null },
    { bone: "rightEye", parent: "head", rest, constraint: null },
  ];
  const skeleton: IAutoMovieSkeleton = {
    id: "face",
    bones,
  };
  const express: ReturnType<typeof prepareHumanExpression> = prepareHumanExpression(skeleton, {
    expressionJoints: [
      { channel: "jawOpen", joint: "jaw", flexion: 16, abduction: 0, twist: 0 },
      { channel: "tongueTipUp", joint: "jaw", flexion: 2, abduction: 0, twist: 0 },
      ...HUMAN_GAZE_JOINTS,
    ],
  });
  const input: IAutoMovieMotionSample = {
    pose: { skeleton: "face", root: null, joints: [] },
    expression: { preset: "neutral", intensity: 0, blendshapes: [
      { channel: "jawOpen", weight: 0.5 },
      { channel: "eyeLookDownLeft", weight: 0.25 },
      { channel: "eyeLookOutLeft", weight: 0.5 },
      { channel: "eyeLookInRight", weight: 0.5 },
      { channel: "mouthSmileRight", weight: 0.5 },
      { channel: "tongueTipUp", weight: 0.5 },
    ] },
  };
  // Binary fractions: 8 degrees of the jaw's own channel and 1 of the other.
  const { sample, weights } = express(input);
  const { joints } = sample.pose;
  assert.ok(nclose(joints.find((row) => row.bone === "jaw")!.flexion!, 9, Number.EPSILON));
  const [left, right] = ["leftEye", "rightEye"].map((eye) => joints.find((row) => row.bone === eye)!);
  assert.ok(nclose(left!.flexion!, HUMAN_EYE_TURN.down / 4, 1e-12));
  // Both eyes look toward the person's left.
  assert.ok(nclose(left!.twist!, HUMAN_EYE_TURN.outer / 2, 1e-12));
  assert.ok(nclose(right!.twist!, HUMAN_EYE_TURN.inner / 2, 1e-12));
  for (const name of ["jawOpen", "mouthSmileRight", "tongueTipUp"])
    assert.ok(nclose(weights.get(name)!, 0.5, Number.EPSILON));
  assert.equal(input.pose.joints.length, 0);
});
