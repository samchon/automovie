import { nclose } from "@automovie/config";
import type {
  IAutoMovieBone,
  IAutoMovieMotionSample,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanExpression } from "./prepareHumanExpression";

test("a partial vowel yields the same jaw share to skin and pose while gaze consumes its own shape", (): void => {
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
  let reads: number = 0;
  const skeleton: IAutoMovieSkeleton = {
    id: "face",
    get bones(): IAutoMovieBone[] {
      ++reads;
      return bones;
    },
  };
  const express: ReturnType<typeof prepareHumanExpression> = prepareHumanExpression(skeleton, {
    lookAt: { type: "bone", horizontalInner: 10, horizontalOuter: 10, verticalUp: 12, verticalDown: 8 },
    expressionJoints: [{ channel: "jawOpen", joint: "jaw", flexion: 16, abduction: 0, twist: 0 }],
    visemeJoints: [{ viseme: "aa", joint: "jaw", flexion: 4, abduction: 0, twist: 0 }],
  });
  const prepared: number = reads;
  assert.ok(prepared > 0);
  const input: IAutoMovieMotionSample = {
    pose: { skeleton: "face", root: null, joints: [] },
    expression: { preset: "neutral", intensity: 0, blendshapes: [
      { channel: "jawOpen", weight: 0.5 },
      { channel: "eyeLookDownLeft", weight: 0.25 },
      { channel: "mouthSmileRight", weight: 0.5 },
    ] },
  };
  // Binary fractions, with the jaw at 8 degrees in silence and 4 at full speech.
  for (const [aa, angle, shape] of [[0.5, 6, 0.25], [1, 4, 0], [0, 8, 0.5], [0.5, 6, 0.25]] as const) {
    const { sample, weights } = express(input, { aa, sil: 1 - aa });
    const { joints } = sample.pose;
    assert.ok(nclose(joints.find((row) => row.bone === "jaw")!.flexion!, angle, Number.EPSILON));
    assert.ok(nclose(joints.find((row) => row.bone === "leftEye")!.flexion!, 2, Number.EPSILON));
    assert.ok(nclose(weights.get("jawOpen")!, shape, Number.EPSILON));
    assert.ok(nclose(weights.get("viseme_aa")!, aa, Number.EPSILON));
    assert.ok(nclose(weights.get("mouthSmileRight")!, 0.5, Number.EPSILON));
    assert.equal(weights.has("eyeLookDownLeft"), false);
    assert.equal(weights.has("viseme_sil"), false);
    assert.throws(() => express(input, { aa: Infinity }), RangeError);
  }
  assert.equal(input.pose.joints.length, 0);
  assert.equal(reads, prepared);
});
