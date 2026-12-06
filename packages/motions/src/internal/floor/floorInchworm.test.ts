import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read a required event at its action-relative second. */
function cue(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((event): boolean => event.name === name);
  assert.ok(found, name);
  return found.time;
}

describe("floorInchworm", () => {
  test("reaches a plank, folds and rises in that order for one cycle", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.inchworm(motionActionContext(body, { count: 1 }));
    assert.equal(plan.ends?.kind, "standing");
    assert.ok(cue(plan, "down") < cue(plan, "plank1"));
    assert.ok(cue(plan, "plank1") < cue(plan, "folded1"));
    assert.ok(cue(plan, "folded1") < cue(plan, "standing"));
    assert.ok(!plan.events.some(({ name }) => name === "plank2"));
  });

  test("refuses zero cycles", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFloor.inchworm(motionActionContext(body, { count: 0 })),
    );
    assert.equal(refusal?.kind, "parameter");
    assert.equal(refusal?.axis, "count");
  });
});
