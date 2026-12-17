import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

/** Read the shared contact-to-release duration in seconds. */
export function readHumanMeetingDwellSeconds(
  shared: IAutoMovieMotionHumanMeeting.IShared,
): number {
  return shared.meeting.instants.relax - shared.meeting.instants.stroke;
}
