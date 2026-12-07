import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { PREHENSION_APERTURE_INTERCEPT } from "../prehension/PREHENSION_APERTURE_INTERCEPT";
import { apertureMargin } from "./apertureMargin";

describe("apertureMargin", () => {
  test("keeps novice safety margin wider than the elite prehension intercept on the path axis", () => {
    const range = apertureMargin();
    assert.equal(range.key, "grip.aperture");
    assert.equal(range.unit, "m");
    assert.equal(range.axis, "path");
    assert.equal(range.elite, PREHENSION_APERTURE_INTERCEPT);
    assert.ok(range.novice > range.elite);
    assert.ok(range.elite > 0);
  });
});
