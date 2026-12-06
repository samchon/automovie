import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read a required event at its action-relative second. */
function cue(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((event): boolean => event.name === name);
  assert.ok(found, name);
  return found.time;
}

describe("floorBearCrawl", () => {
  test("keeps diagonal partners on the same gait beat through one cycle and ends crouched", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    // The gait period scales with the square root of the hip height (1.2 s at 0.93 m).
    const period: number = 1.2 * Math.sqrt(body.measure.hipHeight / 0.93);
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.bearCrawl(motionActionContext(body, { count: 1 }));
    const down: number = cue(plan, "down");
    assert.equal(plan.decisive, "down");
    assert.equal(plan.ends?.kind, "crouched");
    assert.ok(nclose(cue(plan, "leftHandLiftoff1"), down));
    assert.ok(nclose(cue(plan, "rightKneeLiftoff1"), down));
    assert.ok(nclose(cue(plan, "rightHandLiftoff1"), down + period / 2));
    assert.ok(nclose(cue(plan, "leftKneeLiftoff1"), down + period / 2));
    assert.ok(nclose(cue(plan, "leftHandTouchdown1"), down + 0.4 * period));
    assert.ok(!plan.events.some(({ name }) => name === "leftHandLiftoff2"));
  });

  test("keeps the knees clear of the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.bearCrawl(motionActionContext(body, { count: 1 }));
    assert.equal(plan.contacts.some(({ region }) => region === "kneeLeft"), false);
  });

  test("refuses zero cycles", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFloor.bearCrawl(motionActionContext(body, { count: 0 })),
    );
    assert.equal(refusal?.kind, "parameter");
    assert.equal(refusal?.axis, "count");
  });
});
