import type { IAutoMovieMotionHumanMeeting } from "../human/templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * Fit partner holds on the parent gait clock from the arms' reached posture.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartMeetingLink<
  Instant extends string = string,
> {
  /** Bind the partner after all required approaches succeed. */
  readonly type: "meetingLink";

  /** Contact sites and their material interval on the shared gait. */
  readonly props: Omit<IAutoMovieMotionHumanMeeting.ILink<Instant>, "phases">;
}
