import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains a measured forearm contact on two displayed standing bodies.
 *
 * Scenarios:
 * 1. Opposed forearms coincide during a half-open bearing window and keep the feet planted.
 * 2. Separating the actors or naming an unsupported hold refuses preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the material hold, film interval and refused cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads actual public Performance bones and the placed contact window.
 * @evidence contracts/development/testing.md#independent-expectations Places fixed body frames from the measured region points and offsets the separate case by twice the film site's tolerance.
 */
export async function test_motions_authoring_meeting_link_forearm(): Promise<void> {
  meetingLinkArmBearing.verifyBearing(
    await humanFixtureBody("m-average"),
    "forearm",
  );
}
