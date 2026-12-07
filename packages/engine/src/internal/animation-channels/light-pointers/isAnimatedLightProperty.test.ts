import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isAnimatedLightProperty } from "./isAnimatedLightProperty";

describe("isAnimatedLightProperty", () => {
  test("knows the animated light properties and nothing inherited", () => {
    assert.equal(isAnimatedLightProperty("intensity"), true);
    assert.equal(isAnimatedLightProperty("toString"), false);
    assert.equal(isAnimatedLightProperty("bogus"), false);
  });
});
