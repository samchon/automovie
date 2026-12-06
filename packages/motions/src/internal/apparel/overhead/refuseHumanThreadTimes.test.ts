import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuseHumanThreadTimes } from "./refuseHumanThreadTimes";

describe("refuseHumanThreadTimes", () => {
  test("refuses the clock with the opening time as its value", () => {
    const refusal: AutoMovieMotionHumanRefusal = refuseHumanThreadTimes(0.75);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "times");
    assert.equal(refusal.value, 0.75);
    assert.equal(refusal.reason, "the clock leaves no ordered approach and passage");
  });
});
