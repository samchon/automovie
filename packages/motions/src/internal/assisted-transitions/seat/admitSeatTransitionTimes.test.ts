import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitSeatTransitionTimes } from "./admitSeatTransitionTimes";

test("admits two instants strictly ordered inside the action", () => {
  admitSeatTransitionTimes(0.5, 1, 2);
});

test("refuses instants on or past the action's ends or each other, on the instants' axis", () => {
  for (const [first, second] of [
    [0, 1],
    [1, 1],
    [1.5, 1],
    [1, 2],
  ] as const) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => admitSeatTransitionTimes(first, second, 2));
    assert.equal(refusal?.axis, "at", `${first}, ${second}`);
    assert.deepEqual(refusal?.value, [first, second]);
  }
});
