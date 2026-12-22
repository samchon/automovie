import { nclose } from "@automovie/config";
import type { IAutoMovieExpression } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareExpression } from "./prepareExpression";
import { visemeChannels } from "./visemeChannels";

test("speech attenuates only the joints it owns and silence restores the expression", () => {
  const read = prepareExpression({
    visemeTargets: true,
    expressionJoints: [
      { channel: "jawOpen", joint: "jaw", flexion: 20, abduction: 0, twist: 0 },
      { channel: "eyeBlinkLeft", joint: "leftUpperLid", flexion: 15, abduction: 0, twist: 0 },
    ],
    visemeJoints: [{ viseme: "aa", joint: "jaw", flexion: 30, abduction: 0, twist: 0 }],
  });
  const face: IAutoMovieExpression = {
    preset: "neutral", intensity: 1, blendshapes: [
      { channel: "jawOpen", weight: 0.5 }, { channel: "eyeBlinkLeft", weight: 1 },
    ],
  };
  const half = read(face, { aa: 0.5 });
  assert.equal(half.joints[0], 0.25);
  assert.equal(half.weights.get("jawOpen"), 0.25);
  assert.equal(half.joints[1], 1);
  assert.equal(half.joints[2], 0.5);
  assert.equal(read(face, { aa: 1 }).joints[0], 0);
  const quiet = read(face, { sil: 1 });
  assert.equal(quiet.joints[0], 0.5);
  assert.equal(quiet.joints[2], 0);
  assert.equal(half.weights.get("viseme_aa"), 0.5);
});

test("audio reads the sum before the display clamp and dedicated targets reset after speech", () => {
  const voice = { aa: 1, O: 1 };
  assert.ok(nclose(visemeChannels(voice).get("jawOpen")!, 1.6, Number.EPSILON));
  assert.equal(prepareExpression({})(null, voice).weights.get("jawOpen"), 1);
  const direct = prepareExpression({ visemeTargets: true });
  assert.equal(direct(null, voice).weights.get("viseme_aa"), 1);
  assert.equal(direct(null).weights.get("viseme_aa"), 0);
});

test("adds the channels of a preset and the one it takes over from, under the stated ones", () => {
  const { weights } = prepareExpression({})({
    preset: "sad", intensity: 0.5, leaving: { preset: "surprised", intensity: 0.5 },
    blendshapes: [{ channel: "jawOpen", weight: 0.1 }],
  });
  assert.ok(nclose(weights.get("browInnerUp")!, 0.5 * 0.45 + 0.5, 1e-15));
  assert.ok(nclose(weights.get("mouthFrownLeft")!, 0.5 * 0.75, 1e-15));
  assert.equal(weights.get("jawOpen"), 0.1);
});

test("plays a channel the face has no shape for on its neighbours, or reports it", () => {
  const face: IAutoMovieExpression = {
    preset: "neutral", intensity: 1, blendshapes: [
      { channel: "browInnerUpLeft", weight: 0.8 },
      { channel: "tongueTipUp", weight: 1 },
      { channel: "browInnerUp", weight: 0.2 },
    ],
  };
  const plain = prepareExpression({
    expressionJoints: [{ channel: "browInnerUp", joint: "head", flexion: 5, abduction: 0, twist: 0 }],
  })(face);
  // The neighbour's own weight and the projected half add up, in either order.
  assert.ok(nclose(plain.weights.get("browInnerUp")!, 0.2 + 0.4, 1e-15));
  assert.ok(nclose(plain.joints[0]!, 0.6, 1e-15));
  assert.equal(plain.weights.has("browInnerUpLeft"), false);
  assert.deepEqual(plain.unmapped, ["tongueTipUp"]);

  const own = prepareExpression({ facialChannels: ["browInnerUpLeft", "tongueTipUp"] });
  assert.equal(own(null).weights.get("browInnerUpLeft"), 0);
  const shaped = own(face);
  assert.equal(shaped.weights.get("browInnerUpLeft"), 0.8);
  assert.equal(shaped.weights.get("tongueTipUp"), 1);
  assert.equal(shaped.weights.get("browInnerUp"), 0.2);
  assert.deepEqual(shaped.unmapped, []);
});

test("reads empty weights when expression and voice are absent", () => {
  const read = prepareExpression({});
  assert.equal(read(null).weights.size, 0);
});
