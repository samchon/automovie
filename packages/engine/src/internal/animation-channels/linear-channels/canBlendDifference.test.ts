import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { canBlendDifference } from "./canBlendDifference";

describe("canBlendDifference", () => {
  test("blends by a finite difference", () => {
    assert.equal(canBlendDifference(1, 3, 2), true);
  });

  test("refuses a difference that overflowed between finite ends", () => {
    assert.equal(canBlendDifference(-Number.MAX_VALUE, Number.MAX_VALUE, Infinity), false);
  });

  test("keeps an infinite difference that an infinite end implies", () => {
    assert.equal(canBlendDifference(0, Infinity, Infinity), true);
    assert.equal(canBlendDifference(-Infinity, 0, Infinity), true);
  });
});
