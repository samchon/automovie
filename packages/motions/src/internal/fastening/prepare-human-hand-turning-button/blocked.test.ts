import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blocked } from "./blocked";

describe("blocked", () => {
  test("refuses the opening affordance naming the button", () => {
    try {
      blocked("coat.button.2", "the slider stops short of the aperture");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "fastener.opening");
      assert.equal(error.value, "coat.button.2");
      assert.equal(error.reason, "the slider stops short of the aperture");
      assert.equal(
        error.fix,
        "align the crossing angle, extend the slider or widen the aperture",
      );
      return;
    }
    assert.fail("expected a refusal");
  });
});
