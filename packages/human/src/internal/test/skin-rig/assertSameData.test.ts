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

test("differing data is told by its place", () => {
  assert.throws(
    () => assertSameData({ ...DATA, rows: Float32Array.of(0, 1, 3) }, DATA, "data"),
    /data\.rows\[2\]: 3 is not 2/u,
  );
});
