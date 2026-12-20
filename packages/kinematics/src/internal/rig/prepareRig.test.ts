import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareExpression } from "./prepareExpression";
import { prepareRig } from "./prepareRig";
import { visemeChannels } from "./visemeChannels";

test("audio reads the sum before the display clamp and dedicated targets reset after speech", () => {
  const voice = { aa: 1, O: 1 };
  assert.equal(visemeChannels(voice).get("jawOpen"), 1.6);
  assert.equal(prepareExpression({})(null, voice).weights.get("jawOpen"), 1);
  const direct = prepareExpression({ visemeTargets: true });
  assert.equal(direct(null, voice).weights.get("viseme_aa"), 1);
  assert.equal(direct(null).weights.get("viseme_aa"), 0);
});

test("sparse reads retain parent order and detach the rest hierarchy", () => {
  const rest = Transform.identity();
  rest.translation.y = 1;
  const result = prepareRig({ skeleton: { id: "model", bones: [
    { bone: "spine", parent: "hips", constraint: null, rest },
    { bone: "hips", parent: null, constraint: null, rest },
  ] } });
  assert.ok(result.success);
  rest.translation.y = 10;
  const input = { pose: { skeleton: "model", joints: [], root: null } };
  const first = result.value.read(input);
  assert.ok(first.success);
  assert.deepEqual(first.value.bones.map((bone) => bone.bone), ["hips", "spine"]);
  assert.equal(first.value.bones[1]?.worldPosition.y, 2);
  first.value.bones[0]!.worldPosition.y = -10;
  assert.equal(result.value.read(input).value?.bones[0]?.worldPosition.y, 1);
});
