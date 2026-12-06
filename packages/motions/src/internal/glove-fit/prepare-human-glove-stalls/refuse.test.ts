import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws an opening refusal with the stall fix", () => {
    try {
      refuse(4, "the little finger's stall is closed");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "opening");
      assert.equal(error.value, 4);
      assert.equal(error.reason, "the little finger's stall is closed");
      assert.equal(
        error.fix,
        "stage five unobstructed stalls on the displayed digits' passage",
      );
      return;
    }
    assert.fail("expected a refusal");
  });
});
