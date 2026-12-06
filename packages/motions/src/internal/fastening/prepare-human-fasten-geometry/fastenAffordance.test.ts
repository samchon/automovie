import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fastenAffordance } from "./fastenAffordance";

describe("fastenAffordance", () => {
  test("throws an affordance refusal carrying every given fact", () => {
    try {
      fastenAffordance("fastener.slider", 3, "the slider leaves its track", "extend the track");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "fastener.slider");
      assert.equal(error.value, 3);
      assert.equal(error.reason, "the slider leaves its track");
      assert.equal(error.fix, "extend the track");
      return;
    }
    assert.fail("expected a refusal");
  });
});
