import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { refuse } from "./refuse";

test("refuses an unusable transfer staging as an affordance on the named axis", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => refuse("seats", "bench", "the bench is not bounded"));
  assert.equal(refusal?.kind, "affordance");
  assert.equal(refusal?.axis, "seats");
  assert.equal(refusal?.value, "bench");
  assert.equal(refusal?.reason, "the bench is not bounded");
});
