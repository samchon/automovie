import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Keeps a staged sternum on a standing partner's upper back without load.
 *
 * Scenarios:
 * 1. Both displayed surfaces coincide with opposing normals while the soles stay planted.
 * 2. A separated site, another target region, or missing held base refuses the link.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the staged material regions, bearing window and refusal boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both torso surfaces, their colliders and fixed feet through a placed public Meeting.
 * @evidence contracts/development/testing.md#independent-expectations Aligns the two published surface points in the authored pose, reads collider gap independently, and separates the test pair by twice the film site's tolerance.
 */
export async function test_motions_authoring_meeting_link_chest(): Promise<void> {
  meetingLinkArmBearing.verifyBearing(
    await humanFixtureBody("m-average"),
    "chest",
  );
}
