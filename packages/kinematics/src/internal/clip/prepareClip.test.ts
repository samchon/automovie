import type { IAutoMovieClip } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareClip } from "./prepareClip";

test("the clip reader retains linear tracks and isolates duplicate batch samples", () => {
  const values = [0, 0, 0, 2, 4, 6];
  const clip: IAutoMovieClip = { id: "walk", name: null, loop: "none", duration: 2, tracks: [{
    channel: { kind: "node", node: "actor", path: "translation" },
    interpolation: "linear", times: [0, 2], values,
  }] };
  const prepared = prepareClip(clip);
  assert.ok(prepared.success);
  assert.deepEqual(prepared.value.keys, ["node:actor:translation"]);
  values.fill(0);
  const batch = prepared.value.batch([1, NaN, 1, -1, 3]);
  assert.deepEqual(batch[0]?.value?.[0]?.value, [1, 2, 3]);
  assert.equal(batch[1]?.success, false);
  assert.deepEqual(batch[0], batch[2]);
  assert.notEqual(batch[0]?.value?.[0]?.value, batch[2]?.value?.[0]?.value);
  assert.deepEqual(batch[3]?.value?.[0]?.value, [0, 0, 0]);
  assert.deepEqual(batch[4]?.value?.[0]?.value, [2, 4, 6]);
  assert.equal(prepareClip({ ...clip, tracks: [...clip.tracks, ...clip.tracks] }).success, false);
});
