import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("throws an opening refusal, an unmeasured opening as null", () => {
    try {
      refuse(null, "the material has no open boundary cycle");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "opening");
      assert.equal(error.value, null);
      assert.equal(error.reason, "the material has no open boundary cycle");
      assert.equal(
        error.fix,
        "supply one open material boundary cycle at the threading key",
      );
      return;
    }
    assert.fail("expected a refusal");
  });
});
