import assert from "node:assert/strict";
import { test } from "vitest";

import { packHumanSkinChart } from "./packHumanSkinChart";
import { unpackHumanSkinChart } from "./unpackHumanSkinChart";

test("chart triples keep binary64 stations and reject altered declared sizes", () => {
  const field = new Float64Array(3 * 32768);
  for (let i = 0; i < field.length / 3; ++i) {
    field[3 * i] = i >> 12;
    field[3 * i + 1] = (i >> 6) / 511;
    field[3 * i + 2] = (i % 64) * Math.PI / 32;
  }
  field[2] = -0;
  field[5] = Number.MIN_VALUE;
  const encoded = packHumanSkinChart(field);
  assert.ok(encoded);
  assert.ok(encoded.length < field.byteLength);
  assert.deepEqual(unpackHumanSkinChart(encoded, field.length, field.byteLength), field);
  for (const count of [-1, NaN, field.length - 3, field.length + 3, 2 ** 40])
    assert.throws(() => unpackHumanSkinChart(encoded, count, field.byteLength * 2));
  assert.throws(() => unpackHumanSkinChart(encoded, field.length, field.byteLength - 1));
  assert.throws(() => unpackHumanSkinChart(encoded.subarray(0, 10), field.length, field.byteLength));
});
