import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains the posterior lower-arm surface during a shared world translation.
 *
 * Scenarios:
 * 1. The displayed elbows keep their opposed material witnesses and a zero-load contact over the half-open film window.
 * 2. A different affine velocity, a separated witness, and a substituted forearm site each refuse the hold.
 * 3. The opposite-side elbow placement meets at the sites but puts the bodies into collision and refuses the hold.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transported elbow material, film interval and distinct refusal causes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads displayed bones and timed contacts through the public Meeting and Performance operations.
 * @evidence contracts/development/testing.md#independent-expectations Places the canonical elbow sites using the published surface frames and compares their world displacement with the authored velocity. The off-velocity fixture has coincident opening positions. Signed distances measure the displayed material pair and identify the penetrating pair in the opposite-side fixture.
 */
export async function test_motions_authoring_meeting_link_moving_elbow(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "elbow",
  );
}
