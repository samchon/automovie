import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains the actual posterior surface of the elbow on another standing body.
 *
 * Scenarios:
 * 1. The opposed elbow sites and exterior colliders meet while the displayed joint angle and ground plants stay fixed.
 * 2. The limb keeps no load, and a missed site, a grip or an anchor ending inside the hold refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the observed elbow surface and the bounded interval.
 * @evidence contracts/development/testing.md#behavioral-verification Reads placed limb motion, collider separation, support, and refusals from the public link.
 * @evidence contracts/development/testing.md#independent-expectations Positions the bodies from their published region frames, measures the elbow angle from three displayed joints, and reads collider separation independently from the prepared contact.
 */
export async function test_motions_authoring_meeting_link_elbow(): Promise<void> {
  meetingLinkArmBearing.verifyBearing(
    await humanFixtureBody("m-average"),
    "elbow",
  );
}
