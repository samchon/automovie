import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { unavailable } from "./unavailable";

describe("unavailable", () => {
  test("refuses the rise as an affordance with the stated reason and the entry fix", () => {
    const refusal: AutoMovieMotionHumanRefusal = unavailable("the hands are not free");
    assert.deepEqual(
      [refusal.kind, refusal.axis, refusal.value, refusal.reason, refusal.fix, refusal.feasible],
      [
        "affordance",
        "rise",
        true,
        "the hands are not free",
        "enter a stationary reverse-lunge half kneel with free hands and the requested knee bearing",
        null,
      ],
    );
  });
});
