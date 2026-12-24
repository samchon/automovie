import { nclose } from "@automovie/config";
import type { IAutoMovieExpression, IAutoMovieHumanVisemeWeights } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_FACE_SHAPES } from "../expression-channels/HUMAN_FACE_SHAPES";
import type { IExpressionChannels } from "./IExpressionChannels";
import { prepareExpression as prepare } from "./prepareExpression";
import { visemeChannels } from "./visemeChannels";

function prepareExpression(rig: Parameters<typeof prepare>[0]): ReturnType<typeof prepare> {
  return prepare(rig, HUMAN_FACE_SHAPES);
}

test("a face shows the shapes handed over and no others", () => {
  const read = prepare({}, { presets: { aa: [["jawOpen", 0.5]] }, mouths: [["aa", "aa"]] });
  const spoken: IExpressionChannels = read(null, { aa: 1, O: 1 });
  assert.deepEqual([...spoken.weights], [["aa", 1], ["jawOpen", 0.5]]);
  assert.deepEqual([...read({ preset: "happy", intensity: 1, blendshapes: null }).weights], [["happy", 1]]);
});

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
  assert.ok(nclose(visemeChannels(voice, HUMAN_FACE_SHAPES).get("jawOpen")!, 1.6, Number.EPSILON));
  assert.equal(prepareExpression({})(null, voice).weights.get("jawOpen"), 1);
  const direct = prepareExpression({ visemeTargets: true });
  assert.equal(direct(null, voice).weights.get("viseme_aa"), 1);
  assert.equal(direct(null).weights.get("viseme_aa"), 0);
});

test("a sound takes the jaw by its share from the first instant and closes it for closed lips", () => {
  const read = prepareExpression({});
  const face: IAutoMovieExpression = { preset: "surprised", intensity: 1, blendshapes: null };
  const jaw = (visemes: IAutoMovieHumanVisemeWeights): number => read(face, visemes).weights.get("jawOpen")!;
  assert.equal(jaw({ sil: 1 }), 0.75);
  assert.ok(nclose(jaw({ aa: 1e-6, sil: 1 - 1e-6 }), 0.75, 1e-6));
  assert.equal(jaw({ PP: 1 }), 0);
  assert.equal(jaw({ aa: 1 }), 1);
  // A smile stays under the shape of the vowel.
  const smile = read({ preset: "happy", intensity: 0.2, blendshapes: null }, { E: 1 }).weights;
  assert.ok(nclose(smile.get("mouthSmileLeft")!, 0.2 + 0.75, 1e-15));
});

test("a louder voice opens the jaw further, wherever the face carries it", () => {
  const jaws = [{ viseme: "O", joint: "jaw", flexion: 10, abduction: 0, twist: 0 }] as const;
  const voice = { O: 0.5, sil: 0.5 };
  assert.ok(nclose(prepareExpression({ visemeJoints: jaws, visemeTargets: true })(null, voice, 1.5).joints[0]!, 0.75, 1e-15));
  assert.ok(nclose(prepareExpression({})(null, voice, 1.5).weights.get("jawOpen")!, 0.45, 1e-15));
  // A face whose own targets open the mouth takes only what the voice adds.
  assert.ok(nclose(prepareExpression({ visemeTargets: true })(null, voice, 1.5).weights.get("jawOpen")!, 0.15, 1e-15));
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
