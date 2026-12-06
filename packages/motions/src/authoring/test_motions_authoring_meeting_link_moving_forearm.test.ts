import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { meetingLinkArmBearing } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/meetingLinkArmBearing";

/**
 * Retains forearm bearing during the same straight world transport.
 *
 * Scenarios:
 * 1. Two independent clocks display opposed forearms and a zero-load contact over the exact film overlap.
 * 2. A bowed course returns to the same endpoints but refuses the hold.
 * 3. A short anchor, cut at opening, shifted interval, missing or replaced base, and separated surface each refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared transport and the timed, geometric and displayed-base refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public Performance bones, material gaps and half-open contact window and asserts typed link refusals.
 * @evidence contracts/development/testing.md#independent-expectations Uses a world velocity over two independent clocks. The curved control's quadratic term vanishes on both film endpoints and differs at the midpoint. Material separation comes from placed segment shapes.
 */
export async function test_motions_authoring_meeting_link_moving_forearm(): Promise<void> {
  meetingLinkArmBearing.verifyMovingBearing(
    await humanFixtureBody("m-average"),
    "forearm",
  );
}
