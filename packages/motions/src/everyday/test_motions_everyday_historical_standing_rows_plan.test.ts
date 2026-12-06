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
 * Verify the historical standing transitions' support and hold choices.
 *
 * Scenarios:
 * 1. Take a knee and kneel-sit hold for three seconds and end kneeling.
 * 2. The brief kneel holds for one second and ends standing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each historical knee-bearing row and its authored hold or rise.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each named kneel and reads the support region and action events.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored hold lengths and the right knee's ground bearing.
 */
export async function test_motions_everyday_historical_standing_rows_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  for (const [prepare, hold, exit, contact] of [
    [
      AutoMovieMotionHumanStandingTransitions.takeAKnee,
      3,
      "kneeling",
      "kneeContact",
    ],
    [
      AutoMovieMotionHumanStandingTransitions.kneelBriefly,
      1,
      "standing",
      "kneeContact",
    ],
    [
      AutoMovieMotionHumanStandingTransitions.kneelSit,
      3,
      "kneeling",
      "seatOnHeels",
    ],
  ] as const) {
    const plan: IAutoMovieMotionHumanPrepared = prepare(entry);
    const settled: number = second(plan, "settled");
    assert.equal(plan.ends?.kind, exit);
    assert.ok(second(plan, contact) <= settled);
    if (exit === "kneeling") {
      assert.ok(nclose(plan.end - settled, hold));
      assert.ok(!plan.events.some(({ name }) => name === "stood"));
    } else {
      const kneeOff: number = second(plan, "kneeOff");
      assert.ok(kneeOff >= settled + hold - 1e-9);
      assert.ok(second(plan, "stood") > kneeOff);
    }
    assert.ok(
      plan.contacts.some(({ part, region, kind, support }) =>
        part === "rightLowerLeg" &&
        region === "kneeRight" &&
        kind === "bear" &&
        support.kind === "ground",
      ),
      `Expected right knee bearing for ${contact}: ${JSON.stringify(plan.contacts)}`,
    );
  }
}
