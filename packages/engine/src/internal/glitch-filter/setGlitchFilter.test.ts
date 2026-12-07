import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { setGlitchFilter } from "./setGlitchFilter";

describe("setGlitchFilter", () => {
  test("holds a value with no pending flips", () => {
    assert.deepEqual(setGlitchFilter(true), { value: true, count: 0 });
    assert.deepEqual(setGlitchFilter(false), { value: false, count: 0 });
  });
});
