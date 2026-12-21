import assert from "node:assert/strict";
import { test } from "vitest";

import { packHumanSkinIndices } from "./packHumanSkinIndices";
import { unpackHumanSkinIndices } from "./unpackHumanSkinIndices";

test("wide index differences preserve sparse runs, wraparound and triangle winding", () => {
  const field = Uint32Array.from({ length: 4097 }, (_, i) => 65530 + i);
  field.set([0xffffffff, 1, 0, 0x80000000, 65536, 65535, 7, 6, 5]);
  const bytes = packHumanSkinIndices(field);
  assert.ok(bytes);
  assert.deepEqual(unpackHumanSkinIndices(bytes, field.length, field.length), field);
  assert.equal(packHumanSkinIndices(field.subarray(0, 3)), null);
  assert.throws(() => unpackHumanSkinIndices(bytes, field.length, field.length - 1), /bounds/u);
  for (const count of [-1, 0, NaN, Infinity, field.length - 1, field.length + 1, 2 ** 40])
    assert.throws(() => unpackHumanSkinIndices(bytes, count, field.length + 1));
  assert.throws(() => unpackHumanSkinIndices(bytes.slice(0, bytes.length / 2), field.length, field.length));
});
