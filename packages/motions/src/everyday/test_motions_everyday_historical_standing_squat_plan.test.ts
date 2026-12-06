import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanStandingTransitions } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { standingTransitionCueSeconds as second } from "../../../../tooling/test-runner/src/support/motions/everyday/standingTransitionCueSeconds";

/**
 * Verify the historical heels-up squat at its lowest cue.
 *
 * Scenarios:
 * 1. The squat admits its lowest pose, holds for three seconds, then rises.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hold and ascent of the heels-up squat.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the historical squat and reads its authored hold and cut.
 * @evidence contracts/development/testing.md#independent-expectations The deep-squat row declares a three-second hold and opens its kneel cut only during that hold.
 */
export async function test_motions_everyday_historical_standing_squat_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  const squat: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanStandingTransitions.squatSit(entry);
  assert.equal(squat.decisive, "lowest");
  assert.ok(nclose(second(squat, "ascend") - second(squat, "lowest"), 3));
  assert.deepEqual(squat.interrupts.kneel?.[0]?.window, {
    start: "lowest",
    end: "ascend",
  });

}
