import assert from "node:assert/strict";
import { test } from "vitest";

import { assertSameData } from "./assertSameData";

const DATA = {
  name: "skin", none: null, absent: undefined,
  rows: Float32Array.of(0, 1, 2), list: [1, { deep: [3, 4] }], map: new Map([["a", 1]]),
};

test("equal data passes, whoever stores it", () => {
  assertSameData(structuredClone(DATA), DATA, "data");
  assertSameData(Number.NaN, Number.NaN, "data");
});

test.each<[string, unknown, RegExp]>([
  ["a number", { ...DATA, rows: Float32Array.of(0, 1, 3) }, /data\.rows\[2\]: 3 is not 2/u],
  ["the sign of zero", { ...DATA, rows: Float32Array.of(-0, 1, 2) }, /data\.rows\[0\]/u],
  ["the length of a row", { ...DATA, rows: Float32Array.of(0, 1) }, /data\.rows\.length/u],
  ["the type of a row", { ...DATA, rows: [0, 1, 2] }, /data\.rows has another type/u],
  ["a nested number", { ...DATA, list: [1, { deep: [3, 5] }] }, /data\.list\[1\]\.deep\[1\]: 5 is not 4/u],
  ["an entry of a map", { ...DATA, map: new Map([["a", 2]]) }, /data\.map/u],
  ["a key more", { ...DATA, more: 1 }, /data keys/u],
  ["a missing key", { name: "skin" }, /data keys/u],
  ["nothing for an object", null, /data: null is not/u],
])("%s that differs is told by its place, as the general assertion refuses it", (_name, actual, told) => {
  assert.throws(() => assertSameData(actual, DATA, "data"), told);
  assert.throws(() => assert.deepEqual(actual, DATA));
});
