import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareExpression } from "./prepareExpression";
import { visemeChannels } from "./visemeChannels";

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
