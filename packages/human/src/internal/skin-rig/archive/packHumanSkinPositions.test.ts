import assert from "node:assert/strict";
import { test } from "vitest";

import { packHumanSkinPositions } from "./packHumanSkinPositions";
import { unpackHumanSkinPositions } from "./unpackHumanSkinPositions";

test("position planes preserve binary32 coordinates including signed zeros", () => {
  const field = Float32Array.from({ length: 3 * 4096 }, (_, i) => Math.sin(i / 131));
  field.set([-0, 0, 2 ** -149, -(2 ** -149), 1, -1]);
  const bytes = packHumanSkinPositions(field);
  assert.ok(bytes);
  assert.ok(bytes.length < field.byteLength);
  const restored = unpackHumanSkinPositions(bytes, field.length);
  assert.deepEqual(new Uint32Array(restored.buffer), new Uint32Array(field.buffer));
  for (const count of [-1, 0, NaN, Infinity, field.length - 3, field.length + 3, 2 ** 40])
    assert.throws(() => unpackHumanSkinPositions(bytes, count));
  assert.throws(() => unpackHumanSkinPositions(bytes.slice(0, bytes.length / 2), field.length));
  assert.equal(packHumanSkinPositions(field.subarray(0, 3)), null);
});
