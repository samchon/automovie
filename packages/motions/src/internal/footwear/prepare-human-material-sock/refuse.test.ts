import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws an affordance refusal on the given axis and value", () => {
    try {
      refuse("opening", 12, "the cuff has no single rim");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "opening");
      assert.equal(error.value, 12);
      assert.equal(error.reason, "the cuff has no single rim");
      assert.equal(
        error.fix,
        "stage a clear sock chamber with a separately held cuff",
      );
      return;
    }
    assert.fail("expected a refusal");
  });
});
