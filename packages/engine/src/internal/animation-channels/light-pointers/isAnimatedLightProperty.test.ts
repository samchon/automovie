import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { isAnimatedLightProperty } from "./isAnimatedLightProperty";

describe("isAnimatedLightProperty", () => {
  test("knows the animated light properties and nothing inherited", () => {
    assert.equal(isAnimatedLightProperty("intensity"), true);
    assert.equal(isAnimatedLightProperty("toString"), false);
    assert.equal(isAnimatedLightProperty("bogus"), false);
  });
});
