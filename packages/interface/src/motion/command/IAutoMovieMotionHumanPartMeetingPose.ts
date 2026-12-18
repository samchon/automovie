import type { IAutoMovieMotionHumanMeeting } from "../human/templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * Hold a key pose of two or more performers, fitted to their own bodies with its
 * contacts kept.
 */
export interface IAutoMovieMotionHumanPartMeetingPose<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "meetingPose";

  /** The performers, the key pose, its contacts and the window. */
  readonly props: IAutoMovieMotionHumanMeeting.IMesh<Instant>;
}
