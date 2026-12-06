import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/** Read a required event at its action-relative second. */
function cue(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((event): boolean => event.name === name);
  assert.ok(found, name);
  return found.time;
}

describe("sitOnFloorImplementation", () => {
  test("arrives seated at the settled cue, holds three seconds and opens the crawl cut from rest", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.sitOnFloor(motionActionContext(body, {}, { seed: "floor-rows" }));
    const settled: number = cue(plan, "settled");
    assert.equal(plan.ends?.kind, "seated");
    assert.ok(nclose(cue(plan, "seated"), settled));
    assert.ok(nclose(plan.end - settled, 3));
    assert.deepEqual(plan.interrupts.crawl?.[0]?.window, { start: "settled", end: 1 });
  });
});
