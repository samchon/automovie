import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains a sternum contact on two independently keyed minimum-jerk roots.
 *
 * Scenarios:
 * 1. The placed roots use separate action clocks and keep the displayed surfaces and shell in contact throughout the hold.
 * 2. A shorter stop-to-stop root curve meets the same opening and release positions but separates inside the hold and refuses the link.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the transported sites, independent clocks and endpoint-matched refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Places two fixed poses with the public root and Meeting commands and reads the material points, shell gap and timed zero-load contact from Performance.
 * @evidence contracts/development/testing.md#independent-expectations Uses the closed-form quintic 10u³ − 15u⁴ + 6u⁵ for travel and compares the unlinked control at both endpoints and an interior time.
 */
export async function test_motions_authoring_meeting_link_minimum_jerk_chest(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "chest",
    "minimumJerk",
  );
}
