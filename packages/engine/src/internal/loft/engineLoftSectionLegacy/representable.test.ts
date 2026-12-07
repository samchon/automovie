import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { representable } from "./representable";

describe("representable", () => {
  test("returns finite results, including the largest binary64", () => {
    for (const v of [0, -2.5, Number.MAX_VALUE, -Number.MAX_VALUE])
      assert.equal(representable(v), v);
  });

  test("throws its default or given message on overflow", () => {
    assert.throws(() => representable(1e308 * 10), /declared basis extension value row overflows/);
    assert.throws(() => representable(-Infinity, "too far"), /^Error: too far$/);
  });
});
