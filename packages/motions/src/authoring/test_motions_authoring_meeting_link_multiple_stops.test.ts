import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains a sternum bearing contact across a shared interior stop.
 *
 * Scenarios:
 * 1. The half-open contact starts and ends inside different minimum-jerk cells on two film-aligned action clocks.
 * 2. The material sites and collider gap persist on either side of, and at, the shared interior stop.
 * 3. Different travel, a displaced stop time, a jump at the join, a changed attitude, a placed pose writer, or a cut refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cell boundaries, material observations and the conditions the certificate must reject.
 * @evidence contracts/development/testing.md#behavioral-verification Uses Pose.keys with an explicit interior stop and reads Meeting's contacts, bones and colliders from the placed Performance.
 * @evidence contracts/development/testing.md#independent-expectations Computes separate closed-form quintics on the two film intervals and measures a different unlinked path with coincident opening and closing sites but a gap at the interior stop.
 */
export async function test_motions_authoring_meeting_link_multiple_stops(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "chest",
    "multipleStops",
  );
}
