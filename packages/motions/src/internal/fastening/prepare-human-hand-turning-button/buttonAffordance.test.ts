import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { buttonAffordance } from "./buttonAffordance";

describe("buttonAffordance", () => {
  test("refuses the button affordance with the given value", () => {
    try {
      buttonAffordance("coat.button.1", "the button has one face");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "fastener.button");
      assert.equal(error.value, "coat.button.1");
      assert.equal(error.reason, "the button has one face");
      assert.equal(error.fix, "stage opposite faces on a hinged box carried by the slider");
      return;
    }
    assert.fail("expected a refusal");
  });
});
