import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains no-load sternum bearing on the upper back during shared transport.
 *
 * Scenarios:
 * 1. The independently staged torsos keep their material contact over the exact film window.
 * 2. A substituted torso region, unequal or curved travel, and a cut or shifted window refuse the hold.
 * 3. Coincident sternum and back sites on the unstaged bodies refuse inter-body penetration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transported torso surfaces, exact contact window and refusal causes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public Performance's placed contact, bone frames and chest collider distances, and requires typed refusals from the placed link.
 * @evidence contracts/development/testing.md#independent-expectations Aligns the staged sternum and upper back using their published surface frames, reads their world displacement against the authored affine rate, and measures the shell gap independently of the contact.
 */
export async function test_motions_authoring_meeting_link_moving_chest(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "chest",
  );
}
