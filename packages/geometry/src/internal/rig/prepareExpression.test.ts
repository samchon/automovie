import { nclose } from "@automovie/config";
import type { IAutoMovieExpression } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_FACE_SHAPES } from "../expression-channels/HUMAN_FACE_SHAPES";
import { prepareExpression as prepare } from "./prepareExpression";

function prepareExpression(rig: Parameters<typeof prepare>[0]): ReturnType<typeof prepare> {
  return prepare(rig, HUMAN_FACE_SHAPES);
}

test("a face shows the shapes handed over and no others", () => {
  const read = prepare({}, { presets: { aa: [["jawOpen", 0.5]] } });
  assert.deepEqual([...read({ preset: "aa", intensity: 1, blendshapes: null }).weights], [["aa", 1], ["jawOpen", 0.5]]);
  assert.deepEqual([...read({ preset: "happy", intensity: 1, blendshapes: null }).weights], [["happy", 1]]);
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

test("reads empty weights when the expression is absent", () => {
  const read = prepareExpression({});
  assert.equal(read(null).weights.size, 0);
});
