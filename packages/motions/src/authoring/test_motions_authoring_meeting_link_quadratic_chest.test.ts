import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains opposed sternum and upper-back surfaces during shared acceleration.
 *
 * Scenarios:
 * 1. Two independent clocks retain the placed no-load contact during one quadratic translation, even with a cut at release.
 * 2. Unequal acceleration with matching opening position and rate, or unequal travel that agrees at both endpoints, refuses the hold.
 * 3. A rate difference hidden by rounded rebasing, replacement of the admitted base, or a cut inside the window refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transported material sites, the exact interval and the rate and cut refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads simultaneous bones, region witnesses, shell distances and placed contact from the public Performance.
 * @evidence contracts/development/testing.md#independent-expectations Evaluates film-time displacement from the authored acceleration and measures the changed unlinked bodies at both endpoints and halfway between them.
 */
export async function test_motions_authoring_meeting_link_quadratic_chest(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "chest",
    "quadratic",
  );
}
