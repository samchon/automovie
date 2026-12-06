import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { setGlitchFilter } from "./setGlitchFilter";

describe("setGlitchFilter", () => {
  test("holds a value with no pending flips", () => {
    assert.deepEqual(setGlitchFilter(true), { value: true, count: 0 });
    assert.deepEqual(setGlitchFilter(false), { value: false, count: 0 });
  });
});
