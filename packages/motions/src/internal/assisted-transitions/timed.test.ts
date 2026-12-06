import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { timed } from "./timed";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("lifts, holds and sets down over the carry, the lift defaulting to the take and the hold to two seconds", () => {
  const phases = timed(context, {} as never, 0.5);
  assert.equal(phases.end, 2);
  const set = timed(context, { hold: 3, lift: 1, setDown: 0.5 } as never, 0.5);
  assert.equal(set.end, 3);
});

test("refuses a lift and set-down that leave nothing to hold, offering the lift's open range", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => timed(context, { hold: 1, lift: 0.6, setDown: 0.4 } as never, 0.5));
  assert.equal(refusal?.axis, "lift");
  assert.deepEqual(refusal?.feasible, { kind: "range", minimum: 0, maximum: 0.6, unit: "s", open: "maximum" });
});

test("refuses a hold of no length and negative lift or set-down on their own axes", () => {
  for (const [params, axis] of [
    [{ hold: 0 }, "hold"],
    [{ lift: -0.1 }, "lift"],
    [{ setDown: -0.1 }, "setDown"],
  ] as const)
    assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => timed(context, params as never, 0.5))?.axis, axis);
});
