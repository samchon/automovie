import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws with the given class, axis and value and the trouser fix", () => {
    try {
      refuse("reach", "cuff", 0.04, "the hand misses the cuff by 40 mm");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "reach");
      assert.equal(error.axis, "cuff");
      assert.equal(error.value, 0.04);
      assert.equal(error.reason, "the hand misses the cuff by 40 mm");
      assert.equal(
        error.fix,
        "stage a reachable seated foot and hold a clear waistband and cuff in sequence",
      );
      return;
    }
    assert.fail("expected a refusal");
  });
});
