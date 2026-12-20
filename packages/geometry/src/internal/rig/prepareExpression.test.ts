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

test("refuse non-finite channel or viseme weights without retaining the failed read", () => {
  const read = prepareExpression({});
  assert.throws(() => read({ preset: "neutral", intensity: 1, blendshapes: [
    { channel: "jawOpen", weight: NaN },
  ] }), /finite expression weight/);
  assert.throws(() => read(null, { aa: Infinity }), /finite expression weight/);
  assert.throws(() => visemeChannels({ O: NaN }), /Nonfinite viseme weight for O/);
  assert.equal(read(null).weights.size, 0);
});
